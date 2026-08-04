const state = () => ({
	isLoading: false,
	loadingTitle: "Загрузка...",
	loadingSubtitle: "",
	showProgress: false,
	loadingProgress: 0,
	loaderVariant: "default",
	shouldAnimateLogo: false,
})

const mutations = {
	SET_LOADING(state, status) {
		state.isLoading = status
	},
	SET_TITLE(state, title) {
		state.loadingTitle = title
	},
	SET_SUBTITLE(state, subtitle) {
		state.loadingSubtitle = subtitle
	},
	SET_SHOW_PROGRESS(state, show) {
		state.showProgress = show
	},
	SET_PROGRESS(state, value) {
		state.loadingProgress = Math.min(100, Math.max(0, value))
	},
	SET_LOADER_VARIANT(state, variant) {
		state.loaderVariant = variant || "default"
	},
	SET_SHOULD_ANIMATE_LOGO(state, value) {
		state.shouldAnimateLogo = Boolean(value)
	},

	RESET_LOADER(state) {
		state.isLoading = false
		state.loadingTitle = "Загрузка..."
		state.loadingSubtitle = ""
		state.showProgress = false
		state.loadingProgress = 0
		state.loaderVariant = "default"
		state.shouldAnimateLogo = false
	},
}

const actions = {
	showLoader(
		{ commit },
		{
			title = "Загрузка...",
			subtitle = "",
			showProgress = false,
			loaderVariant = "default",
			animateLogo = false,
		} = {}
	) {
		commit("SET_LOADING", true)
		commit("SET_TITLE", title)
		commit("SET_SUBTITLE", subtitle)
		commit("SET_SHOW_PROGRESS", showProgress)
		commit("SET_LOADER_VARIANT", loaderVariant)
		commit("SET_SHOULD_ANIMATE_LOGO", animateLogo)
		if (showProgress) {
			commit("SET_PROGRESS", 0)
		}
	},
	hideLoader({ commit }) {
		commit("SET_LOADING", false)
		commit("RESET_LOADER")
	},
	updateProgress({ commit }, progress) {
		commit("SET_PROGRESS", progress)
	},

	setTitle({ commit }, title) {
		commit("SET_TITLE", title)
	},
	setSubtitle({ commit }, subtitle) {
		commit("SET_SUBTITLE", subtitle)
	},
	setShowProgress({ commit }, show) {
		commit("SET_SHOW_PROGRESS", show)
	},
}

const getters = {
	getIsLoading: state => state.isLoading,
	getLoadingTitle: state => state.loadingTitle,
	getLoadingSubtitle: state => state.loadingSubtitle,
	getShowProgress: state => state.showProgress,
	getLoadingProgress: state => state.loadingProgress,
	getLoaderVariant: state => state.loaderVariant,
	getShouldAnimateLogo: state => state.shouldAnimateLogo,

	getLoaderState: state => ({
		isLoading: state.isLoading,
		loadingTitle: state.loadingTitle,
		loadingSubtitle: state.loadingSubtitle,
		showProgress: state.showProgress,
		loadingProgress: state.loadingProgress,
		loaderVariant: state.loaderVariant,
		shouldAnimateLogo: state.shouldAnimateLogo,
	}),
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
	getters,
}
