'use strict';

/* One-off maintenance script: removes smoke-test accounts and their data. */
const mongoose = require('mongoose');

async function main() {
  await mongoose.connect('mongodb://127.0.0.1:27017/spendwise');
  const users = mongoose.connection.collection('users');
  const expenses = mongoose.connection.collection('expenses');

  const smokeUsers = await users.find({ email: /@test\.dev$/ }).project({ _id: 1 }).toArray();
  const ids = smokeUsers.map((u) => u._id);
  const removedUsers = await users.deleteMany({ _id: { $in: ids } });
  const removedExpenses = await expenses.deleteMany({ user: { $in: ids } });

  console.log(`removed users: ${removedUsers.deletedCount}, expenses: ${removedExpenses.deletedCount}`);
  console.log(`remaining users: ${await users.countDocuments()}, expenses: ${await expenses.countDocuments()}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
