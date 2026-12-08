<script setup>
import { computed } from 'vue';
const props = defineProps({ chore: { type: Object, required: true }, today: String, busy: Boolean });
defineEmits(['edit', 'remove', 'complete']);
const next = computed(() => {
  const { rotation, assignedTo } = props.chore;
  return rotation[(rotation.indexOf(assignedTo) + 1) % rotation.length];
});
const dateLabel = computed(() => new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
}).format(new Date(props.chore.dueDate + 'T00:00:00Z')));
</script>

<template>
  <article class="chore-card">
    <div class="card-meta">
      <span class="room">{{ chore.room }}</span>
      <span class="due" :class="{ late: chore.dueDate < today, now: chore.dueDate === today }">
        <template v-if="chore.dueDate < today">Overdue · </template>
        <template v-else-if="chore.dueDate === today">Today · </template>
        <template v-else>Due </template>
        <time :datetime="chore.dueDate">{{ dateLabel }}</time>
      </span>
    </div>
    <h3>{{ chore.title }}</h3>
    <p v-if="chore.notes" class="notes">{{ chore.notes }}</p>
    <div class="turn">
      <span class="avatar" aria-hidden="true">{{ chore.assignedTo.slice(0,1) }}</span>
      <div><strong>{{ chore.assignedTo }}</strong><small>Next up · {{ next }}</small></div>
      <small class="interval">Every {{ chore.everyDays }} {{ chore.everyDays === 1 ? 'day' : 'days' }}</small>
    </div>
    <p v-if="chore.completedCount" class="history">Last done by {{ chore.lastCompletedBy }} · {{ chore.completedCount }} {{ chore.completedCount === 1 ? 'turn' : 'turns' }} completed</p>
    <div class="card-actions">
      <button class="complete" :disabled="busy" @click="$emit('complete', chore)"><span aria-hidden="true">✓</span> Mark done</button>
      <button class="plain" :disabled="busy" @click="$emit('edit', chore)">Edit</button>
      <button class="plain delete" :disabled="busy" @click="$emit('remove', chore)">Delete</button>
    </div>
  </article>
</template>
