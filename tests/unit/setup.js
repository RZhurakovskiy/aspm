import { config } from '@vue/test-utils'

// Стабы для vuetify
config.stubs['v-app'] = { template: '<div><slot /></div>' }
config.stubs['v-app-bar'] = { template: '<header><slot /></header>' }
config.stubs['v-alert'] = { template: '<div><slot /></div>' }
config.stubs['v-avatar'] = { template: '<span><slot /></span>' }
config.stubs['v-badge'] = { template: '<span><slot /></span>' }
config.stubs['v-bottom-navigation'] = { template: '<nav><slot /></nav>' }
config.stubs['v-bottom-sheet'] = {
	props: ['value'],
	template: '<div v-if="value"><slot /></div>',
}
config.stubs['v-breadcrumbs'] = { template: '<div><slot /></div>' }
config.stubs['v-breadcrumbs-item'] = { template: '<span><slot /></span>' }
config.stubs['v-btn'] = { template: '<button><slot /></button>' }
config.stubs['v-btn-toggle'] = { template: '<div><slot /></div>' }
config.stubs['v-card'] = { template: '<div><slot /></div>' }
config.stubs['v-card-actions'] = { template: '<div><slot /></div>' }
config.stubs['v-card-subtitle'] = { template: '<div><slot /></div>' }
config.stubs['v-card-text'] = { template: '<div><slot /></div>' }
config.stubs['v-card-title'] = { template: '<div><slot /></div>' }
config.stubs['v-checkbox'] = {
	props: ['value'],
	template:
		'<input type="checkbox" :checked="value" @change="$emit(\'input\', $event.target.checked)" />',
}
config.stubs['v-chip'] = { template: '<span><slot /></span>' }
config.stubs['v-col'] = { template: '<div><slot /></div>' }
config.stubs['v-combobox'] = {
	props: ['value'],
	template:
		'<input :value="value" @input="$emit(\'input\', $event.target.value)" />',
}
config.stubs['v-container'] = { template: '<div><slot /></div>' }
config.stubs['v-data-table'] = { template: '<table><slot /></table>' }
config.stubs['v-dialog'] = {
	props: ['value'],
	template: '<div v-if="value"><slot /></div>',
}
config.stubs['v-divider'] = { template: '<hr />' }
config.stubs['v-expansion-panels'] = { template: '<div><slot /></div>' }
config.stubs['v-expansion-panel'] = { template: '<div><slot /></div>' }
config.stubs['v-expansion-panel-header'] = { template: '<div><slot /></div>' }
config.stubs['v-expansion-panel-content'] = { template: '<div><slot /></div>' }
config.stubs['v-flex'] = { template: '<div><slot /></div>' }
config.stubs['v-footer'] = { template: '<footer><slot /></footer>' }
config.stubs['v-form'] = { template: '<form><slot /></form>' }
config.stubs['v-icon'] = { template: '<i><slot /></i>' }
config.stubs['v-img'] = { props: ['src'], template: '<img :src="src" />' }
config.stubs['v-layout'] = { template: '<div><slot /></div>' }
config.stubs['v-list'] = { template: '<ul><slot /></ul>' }
config.stubs['v-list-item'] = { template: '<li><slot /></li>' }
config.stubs['v-list-item-content'] = { template: '<div><slot /></div>' }
config.stubs['v-list-item-subtitle'] = { template: '<div><slot /></div>' }
config.stubs['v-list-item-title'] = { template: '<div><slot /></div>' }
config.stubs['v-menu'] = {
	props: ['value'],
	template: '<div v-if="value"><slot /></div>',
}
config.stubs['v-navigation-drawer'] = {
	props: ['value'],
	template: '<nav v-if="value"><slot /></nav>',
}
config.stubs['v-overflow-btn'] = { template: '<div><slot /></div>' }
config.stubs['v-overlay'] = {
	props: ['value'],
	template: '<div v-if="value"><slot /></div>',
}
config.stubs['v-pagination'] = { template: '<div><slot /></div>' }
config.stubs['v-progress-circular'] = { template: '<div />' }
config.stubs['v-progress-linear'] = { template: '<div />' }
config.stubs['v-radio'] = {
	template: '<label><input type="radio" /><slot /></label>',
}
config.stubs['v-radio-group'] = {
	props: ['value'],
	template:
		'<div @change="$emit(\'input\', $event.target.value)"><slot /></div>',
}
config.stubs['v-responsive'] = { template: '<div><slot /></div>' }
config.stubs['v-row'] = { template: '<div><slot /></div>' }
config.stubs['v-select'] = {
	props: ['items', 'value'],
	template:
		'<select @input="$emit(\'input\', $event.target.value)"><option v-for="i in items" :key="i" :value="i.value || i">{{ i.text || i.title || i }}</option></select>',
}
config.stubs['v-sheet'] = { template: '<div><slot /></div>' }
config.stubs['v-simple-table'] = { template: '<table><slot /></table>' }
config.stubs['v-skeleton-loader'] = { template: '<div />' }
config.stubs['v-slider'] = {
	props: ['value'],
	template:
		'<input type="range" :value="value" @input="$emit(\'input\', $event.target.value)" />',
}
config.stubs['v-snackbar'] = {
	props: ['value'],
	template: '<div v-if="value"><slot /></div>',
}
config.stubs['v-spacer'] = { template: '<div />' }
config.stubs['v-stepper'] = { template: '<div><slot /></div>' }
config.stubs['v-stepper-content'] = { template: '<div><slot /></div>' }
config.stubs['v-stepper-step'] = { template: '<div><slot /></div>' }
config.stubs['v-subheader'] = { template: '<div><slot /></div>' }
config.stubs['v-switch'] = {
	props: ['value'],
	template:
		'<input type="checkbox" :checked="value" @change="$emit(\'input\', $event.target.checked)" />',
}
config.stubs['v-system-bar'] = { template: '<div><slot /></div>' }
config.stubs['v-tab'] = { template: '<div><slot /></div>' }
config.stubs['v-tabs'] = { template: '<div><slot /></div>' }
config.stubs['v-tab-item'] = { template: '<div><slot /></div>' }
config.stubs['v-text-field'] = {
	props: ['value'],
	template:
		'<input :value="value" @input="$emit(\'input\', $event.target.value)" />',
}
config.stubs['v-textarea'] = {
	props: ['value'],
	template:
		'<textarea :value="value" @input="$emit(\'input\', $event.target.value)" />',
}
config.stubs['v-toolbar'] = { template: '<div><slot /></div>' }
config.stubs['v-toolbar-title'] = { template: '<div><slot /></div>' }
config.stubs['v-tooltip'] = { template: '<span><slot /></span>' }
config.stubs['v-autocomplete'] = {
	props: ['items', 'value'],
	template:
		'<input :value="value" @input="$emit(\'input\', $event.target.value)" />',
}
