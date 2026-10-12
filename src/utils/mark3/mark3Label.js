/**
 * Отрисовка этикетки MS Automotiv в <canvas> 800x800 - прямо в браузере, без сервера.
 * Результат отдаётся драйверу как есть: driver.print(printerId, canvas).
 *
 *   const label = new Mark3Label({ fontUrl: "RobotoCondensed.ttf" });
 *   await label.ready();                       // один раз: грузит шрифт
 *   label.render(canvas, {                     // бросает Error с русским текстом, если данные не годятся
 *     plant: "MS Automotiv Nyzhniy Novgorod", label_number: "2000207021", sap_number: "30232688 00",
 *     part_name: "FN B02-B04 Передний бампер 8T ASSY", customer_article: "2803104XKN61A8T",
 *     quantity: "10", package_count: "0", package_type: "UN-PAK (ECM 4091)",
 *     produced_at: "04/08/26 14:11", operator: "2031",
 *   });
 *
 * Холст: 1 пиксель = 1 точка принтера (203 dpi), начало координат - левый верхний угол.
 * Шрифт лежит рядом со страницей, поэтому этикетка одинакова на любом компьютере.
 *
 * render() рисует со сглаживанием - это читаемое превью для экрана. На печать идёт
 * toPrintCanvas(): тот же рисунок, приведённый к чисто чёрно-белому тем же порогом, что и
 * в драйвере. Так на экране текст резкий, а из принтера выходит ровно тот же 1-bit, что и раньше.
 */
export class Mark3Label {
  static SIZE = 800;
  static MAX_FIELD_LENGTH = 60;
  /** Эти поля попадают в штрихкоды Code 128: обязательны и только печатные ASCII. */
  static BARCODE_FIELDS = {
    label_number: "Номер этикетки", sap_number: "SAP номер", customer_article: "Артикул заказчика",
  };

  /** Прочерк в необязательном штрихкод-поле: штрихкод не рисуется, печатается "—". */
  static DASH = "—";

  static isDash(value) {
    const v = String(value ?? "").trim();
    return v === "" || v === "-" || v === Mark3Label.DASH;
  }

  /**
   * @param {Object} [options]
   * @param {string[]} [options.optionalBarcodes] - штрихкод-поля (из BARCODE_FIELDS), которые можно
   *   оставить прочерком. По умолчанию все штрихкод-поля обязательны (страница /LabelPrint).
   */
  constructor({ fontUrl = "RobotoCondensed.ttf", fontFamily = "Mark3Label", optionalBarcodes = [] } = {}) {
    this.fontUrl = fontUrl;
    this.fontFamily = fontFamily;
    this.optionalBarcodes = optionalBarcodes;
    this._ready = null;
  }

  /** Загружает шрифт. Без этого render() рисовал бы системным шрифтом - у всех по-разному. */
  ready() {
    if (!this._ready) {
      // вариативный шрифт: один файл на все начертания, поэтому weight - диапазон
      const face = new FontFace(this.fontFamily, `url(${JSON.stringify(this.fontUrl)})`, { weight: "100 900" });
      this._ready = face.load().then((loaded) => { document.fonts.add(loaded); }, () => {
        this._ready = null;
        throw new Error("Не удалось загрузить шрифт этикетки: " + this.fontUrl);
      });
    }
    return this._ready;
  }

  /** Проверка данных. Возвращает очищенные поля или бросает Error. */
  static validate(fields, optionalBarcodes = []) {
    const clean = {};
    for (const name of ["plant", "label_number", "sap_number", "part_name", "customer_article",
                        "quantity", "package_count", "package_type", "produced_at", "operator"]) {
      const value = String(fields[name] ?? "").trim();
      if (value.length > Mark3Label.MAX_FIELD_LENGTH) {
        throw new Error(`Поле ${name}: не длиннее ${Mark3Label.MAX_FIELD_LENGTH} символов`);
      }
      clean[name] = value;
    }
    for (const [name, title] of Object.entries(Mark3Label.BARCODE_FIELDS)) {
      if (optionalBarcodes.includes(name) && Mark3Label.isDash(clean[name])) {
        clean[name] = Mark3Label.DASH;
        continue;
      }
      if (!clean[name]) throw new Error(`${title}: обязательное поле (идёт в штрихкод)`);
      if (!/^[\x20-\x7e]+$/.test(clean[name])) {
        throw new Error(`${title}: только латиница, цифры и знаки (идёт в штрихкод)`);
      }
    }
    return clean;
  }

  render(canvas, fields) {
    const f = Mark3Label.validate(fields, this.optionalBarcodes);
    if (!document.fonts.check(`700 20px ${this.fontFamily}`)) {
      throw new Error("Шрифт этикетки ещё не загружен: дождитесь label.ready()");
    }
    canvas.width = canvas.height = Mark3Label.SIZE;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, Mark3Label.SIZE, Mark3Label.SIZE);
    ctx.fillStyle = "#000";

    const LEFT = 10, FULL = 780, CAPTION = 18;
    const hline = (x, y, length, t = 3) => ctx.fillRect(x, y, length, t);
    const vline = (x, y, length, t = 3) => ctx.fillRect(x, y, t, length);
    const text = (...a) => this._text(ctx, 700, ...a);       // жирный, для значений
    const caption = (...a) => this._text(ctx, 400, ...a);    // обычный, для подписей

    // шапка: завод + номер этикетки
    text(f.plant, 40, 52, 22);
    vline(598, 56, 38);
    text(f.label_number, 606, 60, 32, 0.75);
    vline(738, 56, 38);

    hline(LEFT, 95, FULL);
    // верхний штрихкод (SAP номер, без пробелов)
    Mark3Label.barcode(ctx, f.sap_number.replace(/ /g, ""), 80, 107, 96, 3);
    vline(620, 95, 121);

    hline(LEFT, 216, FULL);
    caption("номер", 22, 228, CAPTION);
    caption("части:", 22, 250, CAPTION);
    text(f.sap_number, 110, 228, 70, 0.9);
    vline(640, 216, 88);
    caption("индекс", 650, 224, CAPTION);

    hline(LEFT, 304, FULL);
    caption("имя:", 22, 312, CAPTION);
    caption(f.part_name, 98, 310, 22);

    hline(LEFT, 338, FULL);
    caption("номер", 22, 356, CAPTION);
    caption("мат.пок.:", 22, 378, CAPTION);
    text(f.customer_article, 118, 346, 64, 0.9);
    if (!Mark3Label.isDash(f.customer_article)) Mark3Label.barcode(ctx, f.customer_article, 56, 410, 44, 2);

    hline(LEFT, 460, FULL);
    caption("шт/уп:", 16, 488, CAPTION);
    text(f.quantity, 100, 468, 62);
    vline(208, 460, 71);
    caption("упаковка:", 218, 466, CAPTION);
    text(f.package_count, 230, 492, 22);
    text(f.package_type, 390, 476, 50, 0.6);

    hline(LEFT, 531, FULL);
    text(f.produced_at, 14, 540, 22);
    text(f.operator, 14, 566, 22);
    vline(300, 531, 82);

    hline(LEFT, 613, FULL);
    // нижний штрихкод (номер этикетки). Ниже y=785 ничего не рисовать: драйвер отбрасывает 10 нижних строк
    Mark3Label.barcode(ctx, f.label_number, 190, 640, 125, 3);

    return canvas;
  }

  /**
   * Новый холст 800x800 для печати: тот же рисунок, что и на экране, но приведённый к
   * чисто чёрно-белому - ровно те пиксели, что уйдут в принтер. Экранный холст трогать нельзя,
   * иначе превью потеряет сглаживание, поэтому рисуем в отдельный, невидимый холст.
   */
  toPrintCanvas(fields) {
    const canvas = document.createElement("canvas");
    this.render(canvas, fields);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    Mark3Label._toBlackAndWhite(ctx);
    return canvas;
  }

  /** Текст, верх букв ровно на y. squeeze < 1 сжимает по горизонтали (для длинных значений). */
  _text(ctx, weight, value, x, y, size, squeeze = 1) {
    if (!value) return;
    ctx.save();
    ctx.font = `${weight} ${size}px ${this.fontFamily}`;
    ctx.textBaseline = "alphabetic";
    const m = ctx.measureText(value);
    ctx.translate(x, y + m.actualBoundingBoxAscent);
    ctx.scale(squeeze, 1);
    ctx.fillText(value, m.actualBoundingBoxLeft, 0);
    ctx.restore();
  }

  // ---- Code 128, подмножество B -------------------------------------------------------------
  static CODE128 = (
    "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 " +
    "221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 " +
    "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 " +
    "212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
    "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 " +
    "231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
    "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 " +
    "112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
    "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
    "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 " +
    "114131 311141 411131 211412 211214 211232 2331112").split(" ");

  /** Ширины полос и пробелов в модулях, начиная с полосы. */
  static code128Widths(data) {
    if (!/^[\x20-\x7e]+$/.test(data)) throw new Error("В штрихкод можно только печатные ASCII-символы: " + data);
    const START_B = 104, STOP = 106;
    const values = [...data].map((c) => c.charCodeAt(0) - 32);
    const check = (START_B + values.reduce((sum, v, i) => sum + (i + 1) * v, 0)) % 103;
    return [START_B, ...values, check, STOP].flatMap((symbol) => [...Mark3Label.CODE128[symbol]].map(Number));
  }

  /**
   * moduleWidth - ширина узкой полосы в точках, ТОЛЬКО ЦЕЛОЕ: дробная ширина даёт
   * размытые края, и сканер такой штрихкод не читает. Общая ширина:
   * (11 * (data.length + 2) + 13) * moduleWidth. Слева и справа оставлять >= 10 модулей пустыми.
   */
  static barcode(ctx, data, x, y, height, moduleWidth) {
    if (!Number.isInteger(moduleWidth) || moduleWidth < 1) throw new Error("moduleWidth должен быть целым числом >= 1");
    let cursor = Math.round(x);
    Mark3Label.code128Widths(data).forEach((modules, i) => {
      const w = modules * moduleWidth;
      if (i % 2 === 0) ctx.fillRect(cursor, Math.round(y), w, Math.round(height));
      cursor += w;
    });
  }

  /** Тот же порог, что в драйвере (яркость < 128 = чёрное): на экране ровно то, что напечатается. */
  static _toBlackAndWhite(ctx) {
    const image = ctx.getImageData(0, 0, Mark3Label.SIZE, Mark3Label.SIZE);
    const px = image.data;
    for (let i = 0; i < px.length; i += 4) {
      const luminance = (px[i] * 299 + px[i + 1] * 587 + px[i + 2] * 114) / 1000;
      const v = luminance < 128 ? 0 : 255;
      px[i] = px[i + 1] = px[i + 2] = v;
      px[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }
}
