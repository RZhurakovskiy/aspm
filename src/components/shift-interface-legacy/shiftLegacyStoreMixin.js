/**
 * Vuex-привязка legacy-компонентов ShiftInterface (снимок логики на 2026-04-27)
 * к модулю смены: getModelToShift или getModelToShiftPreview.
 */
export default {
  props: {
    storeNamespace: {
      type: String,
      default: "getModelToShift",
    },
  },
  computed: {
    shiftLegacyNs() {
      return this.storeNamespace || "getModelToShift"
    },
    shiftLegacyStoreState() {
      return this.$store.state[this.shiftLegacyNs] || {}
    },
  },
  methods: {
    shiftLegacyGetter(name) {
      const g = this.$store.getters[`${this.shiftLegacyNs}/${name}`]
      return g === undefined ? null : g
    },
  },
}
