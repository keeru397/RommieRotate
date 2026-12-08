require('dotenv').config();
const { ObjectId } = require('mongodb');
const { chores, close } = require('../src/db');
const { choreFields, shiftDate } = require('../src/chore');

const roommates = ['Maya', 'Sam', 'Riley'];
const samples = [
  ['Wipe the kitchen counters', 'Kitchen', 'Clear the toaster corner and wipe underneath.', 2, -1, 0],
  ['Take out the recycling', 'Entryway', 'Empty the blue bin and put in a fresh liner.', 7, 0, 1],
  ['Vacuum the living room', 'Living room', 'Move the ottoman to get under the rug edges.', 7, 1, 2],
  ['Water the window plants', 'Living room', 'Check the soil before watering each pot.', 5, 2, 0],
  ['Clean the bathroom mirror', 'Bathroom', 'Use the microfiber cloth under the sink.', 7, 3, 1],
  ['Sweep the front steps', 'Entryway', 'Return the broom to the coat closet.', 14, 4, 2],
  ['Wash the dish towels', 'Kitchen', 'Hang a clean set by the sink and oven.', 7, 5, 0],
  ['Mop the hallway', 'Hallway', 'Let the floor dry before replacing the runner.', 14, 6, 1]
];

async function seed() {
  const collection = await chores();
  const today = new Date().toISOString().slice(0, 10);
  const operations = samples.map(([title, room, notes, everyDays, offset, assignee], index) => {
    const _id = new ObjectId('71000000000000000000000' + index);
    const fields = choreFields({ title, room, notes, everyDays, dueDate: shiftDate(today, offset),
      rotation: roommates, assignedTo: roommates[assignee] });
    return { updateOne: { filter: { _id }, upsert: true, update: { $setOnInsert: {
      ...fields, revision: 0, completedCount: 0, lastCompletedBy: null, lastCompletedAt: null
    } } } };
  });
  const result = await collection.bulkWrite(operations);
  console.log('Inserted ' + result.upsertedCount + ' sample chores. Existing chores were preserved.');
}
seed().catch(error => {
  console.error('Seed failed (' + error.name + '). Check the Atlas URI, database user, and network access.');
  process.exitCode = 1;
}).finally(close);
