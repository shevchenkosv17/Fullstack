Домашнє завдання 69.1: 


Опис виконаних операцій (script.js)

1. Створено базу даних studentDB та колекцію assignments, додано 5 документів студентів.
2. Виконано пошук студентів із балом вище 80 ($gt: 80).
3. Оновлено бал першого студента з результатом менше 85 ($inc: { score: 5 }) та видалено запис із найменшим балом (findOneAndDelete із сортуванням score: 1).
4. Виведено список лише з іменами та балами студентів через проєкцію.
5. Проведено агрегацію ($group та $match) для обчислення середнього балу за предметами та фільтрації предметів із середнім балом понад 75.
6. Створено унікальний індекс для поля name та проведено порівняльний аналіз плану виконання запиту (COLLSCAN до індексу проти IXSCAN після створення індексу).

Результат виконання скрипта

javascript
[
  {
    _id: ObjectId('6b2a251bec02807c638a089e'),
    name: 'Alex',
    subject: 'Math',
    score: 82
  },
  {
    _id: ObjectId('6b2a251bec02807c638a089f'),
    name: 'Maria',
    subject: 'Math',
    score: 91
  },
  {
    _id: ObjectId('6b2a251bec02807c638a08a1'),
    name: 'Olena',
    subject: 'Physics',
    score: 88
  }
]
[
  {
    name: 'Alex',
    score: 87
  },
  {
    name: 'Maria',
    score: 91
  },
  {
    name: 'Olena',
    score: 88
  },
  {
    name: 'Dmytro',
    score: 74
  }
]
[
  {
    _id: 'Physics',
    averageScore: 88
  },
  {
    _id: 'Math',
    averageScore: 89
  },
  {
    _id: 'History',
    averageScore: 74
  }
]
[
  {
    _id: 'Math',
    averageScore: 89
  },
  {
    _id: 'Physics',
    averageScore: 88
  }
]
{
  stageBefore: 'COLLSCAN',
  executionTimeMillisBefore: 0,
  totalDocsExaminedBefore: 4
}
[
  {
    _id: ObjectId('6b2a251bec02807c638a089e'),
    name: 'Alex',
    subject: 'Math',
    score: 87
  }
]
{
  stageAfter: 'IXSCAN',
  executionTimeMillisAfter: 0,
  totalDocsExaminedAfter: 1
}
