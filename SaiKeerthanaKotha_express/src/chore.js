function bad(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function stringField(value, label, limit, required = true) {
  if (typeof value !== 'string') throw bad(label + ' must be text.');
  const text = value.trim();
  if ((required && !text) || text.length > limit) {
    throw bad(label + ' must be ' + (required ? '1' : '0') + ' to ' + limit + ' characters.');
  }
  return text;
}

function choreFields(input = {}) {
  const title = stringField(input.title, 'Chore name', 80);
  const room = stringField(input.room, 'Room', 50);
  const notes = stringField(input.notes ?? '', 'Notes', 300, false);
  const { dueDate, everyDays } = input;
  if (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      !Number.isFinite(Date.parse(dueDate)) || new Date(dueDate).toISOString().slice(0, 10) !== dueDate ||
      dueDate < '1900-01-01' || dueDate > '9998-12-31') throw bad('Choose a valid due date.');
  if (!Number.isInteger(everyDays) || everyDays < 1 || everyDays > 365) throw bad('Repeat interval must be 1 to 365 days.');
  if (!Array.isArray(input.rotation) || input.rotation.length < 2 || input.rotation.length > 12) {
    throw bad('Enter 2 to 12 roommates in rotation order.');
  }
  const rotation = input.rotation.map(name => stringField(name, 'Roommate name', 40));
  if (rotation.some(name => name.includes(',')) || new Set(rotation.map(name => name.toLowerCase())).size !== rotation.length) {
    throw bad('Use unique roommate names without commas.');
  }
  const assignedTo = stringField(input.assignedTo, 'Assigned roommate', 40);
  if (!rotation.includes(assignedTo)) throw bad('The assigned roommate must belong to the rotation.');
  return { title, room, notes, dueDate, everyDays, rotation, assignedTo };
}

function shiftDate(date, days) {
  const next = new Date(date + 'T00:00:00Z');
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

function nextTurn(chore, today = new Date().toISOString().slice(0, 10)) {
  const index = chore.rotation.indexOf(chore.assignedTo);
  const base = chore.dueDate > today ? chore.dueDate : today;
  const dueDate = shiftDate(base, chore.everyDays);
  if (dueDate > '9998-12-31') throw bad('Edit the due date before completing this chore.');
  return {
    assignedTo: chore.rotation[(index + 1) % chore.rotation.length],
    lastCompletedBy: chore.assignedTo,
    lastCompletedAt: new Date(),
    dueDate
  };
}

module.exports = { choreFields, nextTurn, shiftDate, bad };
