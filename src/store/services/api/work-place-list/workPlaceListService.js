class WorkPlaceListService {
  constructor(httpClient) {
    this.http = httpClient;
  }

  async getOperatorsDialogView(layoutId, filters = {}, options = {}) {
    const response = await this.http.post(
      "/operators-dialog/operators_dialog_view",
      {
        layout_id: layoutId,
        filters,
      },
      options,
    );
    return response.data;
  }

  async getOperatorsDialogOperatorOptions(options = {}) {
    const response = await this.http.post(
      "/ControlList/getWorkers",
      {},
      options,
    );
    return response.data;
  }
}

export default WorkPlaceListService;
