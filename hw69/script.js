db = db.getSiblingDB("studentDB");

db.assignments.drop();

db.createCollection("assignments");

db.assignments.insertMany([
  { name: "Alex", subject: "Math", score: 82 },
  { name: "Maria", subject: "Math", score: 91 },
  { name: "Andriy", subject: "Physics", score: 65 },
  { name: "Olena", subject: "Physics", score: 88 },
  { name: "Dmytro", subject: "History", score: 74 }
]);

printjson(db.assignments.find({ score: { $gt: 80 } }).toArray());

db.assignments.updateOne(
  { score: { $lt: 85 } },
  { $inc: { score: 5 } }
);

db.assignments.findOneAndDelete({}, { sort: { score: 1 } });

printjson(db.assignments.find({}, { name: 1, score: 1, _id: 0 }).toArray());

printjson(
  db.assignments.aggregate([
    {
      $group: {
        _id: "$subject",
        averageScore: { $avg: "$score" }
      }
    }
  ]).toArray()
);

printjson(
  db.assignments.aggregate([
    {
      $group: {
        _id: "$subject",
        averageScore: { $avg: "$score" }
      }
    },
    {
      $match: {
        averageScore: { $gt: 75 }
      }
    }
  ]).toArray()
);

const explainBefore = db.assignments.find({ name: /^A/ }).explain("executionStats");
printjson({
  stageBefore: explainBefore.queryPlanner.winningPlan.stage,
  executionTimeMillisBefore: explainBefore.executionStats.executionTimeMillis,
  totalDocsExaminedBefore: explainBefore.executionStats.totalDocsExamined
});

db.assignments.createIndex({ name: 1 }, { unique: true });

printjson(db.assignments.find({ name: /^A/ }).toArray());

const explainAfter = db.assignments.find({ name: /^A/ }).explain("executionStats");
printjson({
  stageAfter: explainAfter.queryPlanner.winningPlan.inputStage.stage,
  executionTimeMillisAfter: explainAfter.executionStats.executionTimeMillis,
  totalDocsExaminedAfter: explainAfter.executionStats.totalDocsExamined
});
