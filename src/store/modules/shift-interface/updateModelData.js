import { httpServer } from "@/api/httpClient";

const state = {
  successMessage: null,
};

const mutations = {
  SET_SUCCESS_MESSAGE(state, response) {
    state.successMessage = response;
  },
};

const actions = {
  async updateModel({ commit }, payload) {
    try {
      const response = await httpServer.post(
        "/master_workplace/editModel2id",
        payload
      );
    } catch (error) {
      console.log(error);

      throw error;
    }
  },
};
export default {
  namespaced: true,
  state,
  actions,
  mutations,
};
