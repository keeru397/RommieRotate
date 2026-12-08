<script setup>
import { ref, computed, watch, onMounted } from 'vue';
const props = defineProps({ chore: Object, busy: Boolean, error: String });
const emit = defineEmits(['save', 'close']);
const dialog = ref(null);
const original = props.chore;
const title = ref(original?.title || '');
const room = ref(original?.room || '');
const notes = ref(original?.notes || '');
const dueDate = ref(original?.dueDate || new Date().toISOString().slice(0, 10));
const everyDays = ref(original?.everyDays ?? 7);
const names = ref(original?.rotation.join(', ') || '');
const rotation = computed(() => names.value.split(',').map(s => s.trim()).filter(Boolean));
const assignedTo = ref(original?.assignedTo || '');
watch(rotation, list => { if (!list.includes(assignedTo.value)) assignedTo.value = list[0] || ''; });
onMounted(() => dialog.value.showModal());
function submit() {
  emit('save', { title: title.value, room: room.value, notes: notes.value, dueDate: dueDate.value,
    everyDays: everyDays.value, rotation: rotation.value, assignedTo: assignedTo.value });
}
</script>

<template>
  <dialog ref="dialog" aria-labelledby="form-title" @cancel.prevent="!busy && $emit('close')">
    <form @submit.prevent="submit">
      <h2 id="form-title">{{ original ? 'Edit chore' : 'Add a chore' }}</h2>
      <label>Chore name<input v-model.trim="title" maxlength="80" required autofocus></label>
      <label>Room<input v-model.trim="room" placeholder="e.g. Kitchen" maxlength="50" required></label>
      <div class="pair">
        <label>Due date<input v-model="dueDate" type="date" min="1900-01-01" max="9998-12-31" required></label>
        <label>Repeat every (days)<input v-model.number="everyDays" type="number" min="1" max="365" required></label>
      </div>
      <label>Roommates in rotation order<input v-model="names" placeholder="Maya, Sam, Riley" required>
        <small>Enter 2–12 names, separated by commas.</small></label>
      <label>Current roommate<select v-model="assignedTo" required>
        <option disabled value="">Enter roommates first</option>
        <option v-for="(name, index) in rotation" :key="index">{{ name }}</option>
      </select></label>
      <label>Notes (optional)<textarea v-model.trim="notes" rows="2" maxlength="300"></textarea></label>
      <p v-if="error" role="alert" class="error">{{ error }}</p>
      <div class="form-actions"><button type="button" class="plain" :disabled="busy" @click="$emit('close')">Cancel</button>
        <button class="primary" :disabled="busy">{{ busy ? 'Saving…' : 'Save chore' }}</button></div>
    </form>
  </dialog>
</template>
