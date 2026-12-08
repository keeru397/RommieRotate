<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import BoardFilters from './components/BoardFilters.vue';
import ChoreCard from './components/ChoreCard.vue';
import ChoreForm from './components/ChoreForm.vue';
import { request } from './api';

const chores = ref([]);
const query = ref('');
const person = ref('');
const busy = ref(false);
const loading = ref(true);
const loaded = ref(false);
const error = ref('');
const notice = ref('');
const editing = ref(null);
const formOpen = ref(false);
const today = ref(new Date().toISOString().slice(0, 10));
let clock;
const people = computed(() => [...new Set(chores.value.flatMap(c => c.rotation))].sort());
const due = computed(() => chores.value.filter(c => c.dueDate <= today.value).length);
const turns = computed(() => chores.value.reduce((total, c) => total + c.completedCount, 0));
const visible = computed(() => {
  const phrase = query.value.trim().toLowerCase();
  return chores.value.filter(c => (!person.value || c.assignedTo === person.value) &&
    (c.title + ' ' + c.room).toLowerCase().includes(phrase))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title));
});
async function load() {
  loading.value = true;
  error.value = '';
  try {
    const records = await request();
    if (!Array.isArray(records)) throw new Error('The API did not return a list of chores.');
    chores.value = records;
    loaded.value = true;
    if (!people.value.includes(person.value)) person.value = '';
  } catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
onMounted(() => {
  load();
  clock = setInterval(() => { today.value = new Date().toISOString().slice(0, 10); }, 60000);
});
onUnmounted(() => clearInterval(clock));

function openForm(chore = null) {
  editing.value = chore;
  error.value = ''; notice.value = ''; formOpen.value = true;
}
async function mutate(operation) {
  if (busy.value) return;
  busy.value = true;
  notice.value = ''; error.value = '';
  try { await operation(); }
  catch (err) {
    if (err.status === 409 || err.status === 404) {
      formOpen.value = false;
      await load();
    }
    error.value = [err.message, error.value].filter(Boolean).join(' ');
  } finally { busy.value = false; }
}
function replace(chore) {
  chores.value = [...chores.value.filter(c => c._id !== chore._id), chore];
  if (!people.value.includes(person.value)) person.value = '';
}
function save(fields) {
  mutate(async () => {
    const current = editing.value;
    const result = current
      ? await request('/chores/' + current._id, 'PUT', { ...fields, revision: current.revision })
      : await request('/chores', 'POST', fields);
    replace(result);
    formOpen.value = false;
    notice.value = current ? 'Changes saved.' : 'Chore added.';
  });
}
function complete(chore) {
  mutate(async () => {
    const updated = await request('/chores/' + chore._id + '/complete', 'PATCH', { revision: chore.revision });
    replace(updated);
    notice.value = chore.title + ' completed. ' + updated.assignedTo + ' has the next turn.';
  });
}
function remove(chore) {
  if (!window.confirm('Delete “' + chore.title + '” from the board?')) return;
  mutate(async () => {
    await request('/chores/' + chore._id, 'DELETE', { revision: chore.revision });
    chores.value = chores.value.filter(c => c._id !== chore._id);
    if (!people.value.includes(person.value)) person.value = '';
    notice.value = 'Chore deleted.';
  });
}
</script>

<template>
  <header class="mast"><div class="wrap brand"><span class="mark" aria-hidden="true">↻</span>Roomie Rotate</div></header>
  <main class="wrap">
    <section class="hero">
      <div><h1>The chore board<span>.</span></h1><p>See whose turn it is and what’s due next.</p></div>
      <button class="primary add" :disabled="busy || loading || !loaded" @click="openForm()"><b aria-hidden="true">＋</b> Add chore</button>
    </section>
    <div v-if="loaded" class="stats">
      <div><strong>{{ chores.length }}</strong><span>Active chores</span></div>
      <div><strong>{{ due }}</strong><span>Due now</span></div>
      <div><strong>{{ turns }}</strong><span>Turns completed</span></div>
    </div>
    <section class="board" aria-label="Household chores" :aria-busy="loading">
      <BoardFilters v-if="loaded" v-model:query="query" v-model:person="person" :people="people" />
      <p v-if="notice" role="status" class="notice">{{ notice }}</p>
      <div v-if="error && !formOpen" role="alert" class="error">{{ error }} <button class="plain" :disabled="busy || loading" @click="load">Reload board</button></div>
      <p v-if="loading" role="status">Loading chores…</p>
      <template v-else-if="loaded">
        <div class="section-title"><h2>Chores</h2><span>{{ visible.length }} {{ visible.length === 1 ? 'chore' : 'chores' }} · Earliest due first</span></div>
        <div v-if="visible.length" class="cards">
          <ChoreCard v-for="chore in visible" :key="chore._id" :chore="chore" :today="today" :busy="busy"
            @edit="openForm" @remove="remove" @complete="complete" />
        </div>
        <p v-else-if="chores.length">No matching chores. <button class="plain" @click="query = ''; person = ''">Clear filters</button></p>
        <p v-else>Your board is empty. Add a chore to start a rotation.</p>
      </template>
    </section>
  </main>
  <ChoreForm v-if="formOpen" :chore="editing" :busy="busy" :error="error" @close="formOpen = false; error = ''" @save="save" />
</template>
