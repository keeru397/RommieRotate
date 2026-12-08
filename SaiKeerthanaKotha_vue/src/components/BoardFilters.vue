<script setup>
defineProps({ query: String, person: String, people: Array });
defineEmits(['update:query', 'update:person']);
</script>

<template>
  <div class="filters">
    <label class="search"><span>Search chores</span>
      <input type="search" :value="query" placeholder="Search by chore or room" @input="$emit('update:query', $event.target.value)">
    </label>
    <label><span>Assigned to</span>
      <select :value="person" @change="$emit('update:person', $event.target.value)">
        <option value="">All roommates</option>
        <option v-for="name in people" :key="name">{{ name }}</option>
      </select>
    </label>
  </div>
</template>
