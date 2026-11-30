/**
 * Клиент локального драйвера этикеточного принтера (mark3-driver) для страниц
 * вроде andon.ru. Страница приходит с сервера, а драйвер работает на компьютере
 * оператора, поэтому адрес всегда "этот компьютер": у каждого свой принтер.
 *
 *   const driver = new Mark3Driver();                 // http://127.0.0.1:8790
 *   const [printer] = await driver.printers();        // [{id, name, model, alive}]
 *   const status = await driver.status(printer.id);   // {ready, problems: [...], details}
 *   await driver.print(printer.id, canvasOrBlob);     // картинка СТРОГО 800x800
 *
 * Все методы бросают Error с понятным русским текстом: его можно показывать оператору.
 */
import { DEMO_MODE } from '@/config/appEnv';

export class Mark3Driver {
  constructor(baseUrl = "http://127.0.0.1:8790") {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async _call(path, options) {
    if (DEMO_MODE) {
      if (path === '/api/printers') return { printers: [] };
      throw new Error('Печать этикеток недоступна в деморежиме.');
    }
    let response;
    try {
      response = await fetch(this.baseUrl + path, options);
    } catch (e) {
      // fetch не различает "драйвер не запущен" и "браузер запретил доступ к 127.0.0.1"
      throw new Error("Драйвер принтера на этом компьютере не отвечает. Проверьте, что он запущен, "
        + "и что браузер не запретил сайту доступ к локальной сети.");
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || ("Ошибка драйвера: HTTP " + response.status));
    return data;
  }

  /** Принтеры, подключённые к ЭТОМУ компьютеру. У неотвечающего id === null. */
  async printers() {
    return (await this._call("/api/printers")).printers;
  }

  /** {alive, ready, problems, details}. ready=false -> в problems причины по-русски. */
  status(printerId) {
    return this._call(`/api/printers/${printerId}/status`);
  }

  /** Человеческое название принтера (хранится на этом компьютере). "" - убрать. */
  rename(printerId, name) {
    return this._call(`/api/printers/${printerId}/name`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    });
  }

  /**
   * Печать. image: <canvas> 800x800, либо Blob/File с PNG/JPEG 800x800.
   * Успех значит "принтер принял задание", а не "этикетка вышла" - прошивка
   * этого не сообщает. После печати имеет смысл перечитать status().
   */
  async print(printerId, image) {
    const blob = image instanceof HTMLCanvasElement
      ? await new Promise((resolve) => image.toBlob(resolve, "image/png"))
      : image;
    return this._call(`/api/printers/${printerId}/print`, {
      method: "POST", headers: { "Content-Type": blob.type || "image/png" }, body: blob,
    });
  }
}
