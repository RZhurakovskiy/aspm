<template>
  <div>
    <v-dialog width="600" v-model="isLocalDialogVisible">
      <v-card>
        <v-card-title
          :style="{ backgroundColor: accentBackgroundColor }"
          class="text-subtitle-2 text-center white--text mb-10"
        >
          <v-row>
            <v-col> Добавление ответственного: </v-col>
          </v-row>
        </v-card-title>
        <v-card-text>
          <v-row>
            <v-spacer></v-spacer>
            <v-col cols="10">
              <span class="font-weight-bold">Ответственный:</span>
              <v-autocomplete
                class="mt-2"
                v-model="localSelectedUsers"
                :items="localUsers"
                item-text="fullname"
                item-value="id"
                dense
                chips
                small-chips
                multiple
                solo
              >
                <template v-slot:selection="{ item, index }">
                  <v-chip>
                    {{ item.fullname }}
                    <v-icon small @click="removeUser(index)">mdi-close</v-icon>
                  </v-chip>
                </template>
              </v-autocomplete>
            </v-col>
            <v-spacer></v-spacer>
          </v-row>
        </v-card-text>
        <v-divider></v-divider>
        <v-card-actions class="d-flex justify-space-around pt-4 pb-4">
          <v-btn
            class="white--text pt-3 pb-3"
            width="160px"
            :style="{ backgroundColor: buttonCanselBackground }"
            @click="closeDialog()"
          >
            ОТМЕНА
          </v-btn>
          <v-btn
            class="white--text pt-3 pb-3"
            width="160px"
            :style="{ backgroundColor: accentBackground }"
            @click="saveResponsible()"
          >
            сохранить
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import {
  accentBackground,
  accentBackgroundColor,
  buttonCanselBackground,
} from "@/constans/colors.js"

export default {
  // пропсы из родительского компонента
  props: {
    dialogAddResponsible: {
      type: Boolean,
      required: true,
    },
    selectedUsers: {
      type: Array,
      default: () => [],
    },
    users: {
      type: Array,
      default: () => [],
    },
  },
  data() {
    return {
      // локальные переменные компонента для отслеживания мутации
      isLocalDialogVisible: this.dialogAddResponsible,
      localSelectedUsers: this.selectedUsers,
      localUsers: this.users,
      accentBackground,
      buttonCanselBackground,
      accentBackgroundColor,
    };
  },
  watch: {
    // обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
    dialogAddResponsible(newVal) {
      this.isLocalDialogVisible = newVal;
    },
    isLocalDialogVisible(newVal) {
      this.$emit("update:dialogAddResponsible", newVal);
    },

    // обновление состояния v-model переменной selectedUsers в родительском компоненте передаваемой из props
    selectedUsers(newVal) {
      this.localSelectedUsers = newVal;
    },
    localSelectedUsers(newVal) {
      this.$emit("update:selectedUsers", newVal);
    },

    // обновление состояния v-model переменной users в родительском компоненте передаваемой из props, может вызвана мутация массива при изменении его длины
    users(newVal) {
      this.localUsers = newVal;
    },
    localUsers(newVal) {
      this.$emit("update:users", newVal);
    },
  },
  methods: {
    // emit фнкции сохранения новой точтки простоя в родительский компонент
    saveResponsible() {
      this.$emit("saveResponsible", this.localSelectedUsers);
      this.isLocalDialogVisible = false;
      this.localSelectedUsers = [];
    },
    removeUser(index) {
      this.localSelectedUsers.splice(index, 1);
    },
    closeDialog() {
      this.isLocalDialogVisible = false;
      this.localSelectedUsers = [];
    },
  },
};
</script>
