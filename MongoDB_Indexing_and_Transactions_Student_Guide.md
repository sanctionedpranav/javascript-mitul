# MongoDB Module: Indexing and Transactions

This module covers two important concepts that help developers move from writing basic MongoDB queries to building databases that perform efficiently and handle critical business operations reliably.

## Learning outcomes

By the end of this module, students should be able to:

- Explain why MongoDB queries become slow and how indexes help.
- Create, inspect, and remove indexes.
- Select appropriate index types for common application queries.
- Read query execution statistics using `explain("executionStats")`.
- Explain single-document atomicity and multi-document transactions.
- Describe the ACID properties.
- Implement transactions in `mongosh`, the MongoDB Node.js driver, and Mongoose.
- Identify when a transaction is necessary and when a single-document atomic update is sufficient.

---

# Part 1 — MongoDB Indexing

## 1. Why do we need indexing?

Imagine an e-commerce application containing 10 lakh orders. Each order has information such as:

```javascript
{
    orderId: "ORD101",
    customerId: "CUST501",
    status: "DELIVERED",
    totalAmount: 4500,
    createdAt: new Date()
}
```

A customer opens their dashboard and asks for their orders. The backend executes:

```javascript
db.orders.find({
    customerId: "CUST501"
});
```

Without a suitable index, MongoDB may need to examine many documents in the collection to find the matching records. This is called a **collection scan** (`COLLSCAN`).

Think of searching for one student's name in a register containing 10 lakh records without an alphabetical index. You may have to check every record.

An **index** is a separate data structure that stores indexed field values and references to the corresponding documents. MongoDB uses indexes to locate matching documents more efficiently. Standard MongoDB indexes use B-tree data structures.

### Without an index

MongoDB may examine a large portion of the collection to find matching documents.

### With an index

MongoDB can use the index to locate matching records, then fetch the documents when necessary.

**Important:** Indexes can improve query performance, but they consume storage and must be maintained when documents are inserted, updated, or deleted. Too many indexes can slow down write operations.

## 2. How does an index work?

Create a practice collection:

```javascript
db.students.insertMany([
    { rollNo: 101, name: "Aman", marks: 85 },
    { rollNo: 102, name: "Rahul", marks: 90 },
    { rollNo: 103, name: "Simran", marks: 75 },
    { rollNo: 104, name: "Priya", marks: 95 },
    { rollNo: 105, name: "Karan", marks: 80 }
]);
```

Run a query:

```javascript
db.students.find({ rollNo: 104 });
```

Create an index on `rollNo`:

```javascript
db.students.createIndex({
    rollNo: 1
});
```

MongoDB now maintains an ordered index on `rollNo`. This can make lookups using that field more efficient.

### Important terminology

| Term | Meaning |
|---|---|
| `COLLSCAN` | MongoDB scans documents in the collection. |
| `IXSCAN` | MongoDB scans entries in an index. |
| Index key | The field or fields stored in the index. |
| Index entry | An indexed value associated with a document reference. |
| Query planner | The component that evaluates possible query execution plans. |
| Covered query | A query that can be answered using only index data, without fetching the full documents. |

MongoDB automatically creates a unique index on `_id` for every collection. You do not need to create this index yourself.

View existing indexes:

```javascript
db.students.getIndexes();
```

## 3. Creating and managing indexes

Basic syntax:

```javascript
db.collection.createIndex({
    fieldName: 1
});
```

`1` represents ascending order and `-1` represents descending order.

Example:

```javascript
db.students.createIndex({
    name: 1
});
```

View indexes:

```javascript
db.students.getIndexes();
```

Drop a named index:

```javascript
db.students.dropIndex("name_1");
```

Drop all indexes except the default `_id` index:

```javascript
db.students.dropIndexes();
```

View index usage statistics:

```javascript
db.students.aggregate([
    {
        $indexStats: {}
    }
]);
```

## 4. Types of indexes in MongoDB

### A. Single-field index

A single-field index is created on one field.

```javascript
db.products.createIndex({
    price: 1
});
```

Useful when the application frequently filters or sorts using one field.

Examples:

```javascript
db.products.find({
    price: {
        $gt: 1000
    }
});
```

```javascript
db.products.find().sort({
    price: 1
});
```

**Real-world use cases:** Finding products under a certain price or sorting products by price.

### B. Compound index

A compound index contains multiple fields.

Suppose an application frequently executes:

```javascript
db.orders.find({
    customerId: "CUST501",
    status: "DELIVERED"
}).sort({
    createdAt: -1
});
```

A compound index can support this access pattern:

```javascript
db.orders.createIndex({
    customerId: 1,
    status: 1,
    createdAt: -1
});
```

#### Why does field order matter?

For the index `{ customerId: 1, status: 1, createdAt: -1 }`, its useful leading prefixes are:

```javascript
{ customerId: 1 }
```

```javascript
{ customerId: 1, status: 1 }
```

```javascript
{ customerId: 1, status: 1, createdAt: -1 }
```

A query filtering only on `status` generally cannot use this compound index as efficiently because `status` is not the leading field.

#### The ESR guideline

ESR stands for:

- **E — Equality:** fields matched using equality conditions.
- **S — Sort:** fields used for sorting.
- **R — Range:** fields matched using range conditions.

A useful starting guideline is to place equality fields first, sort fields next, and range fields after them.

Example index:

```javascript
db.orders.createIndex({
    customerId: 1,
    createdAt: -1,
    totalAmount: 1
});
```

Example query:

```javascript
db.orders.find({
    customerId: "CUST501",
    totalAmount: {
        $gte: 1000
    }
}).sort({
    createdAt: -1
});
```

Here, `customerId` is an equality condition, `createdAt` is the sort field, and `totalAmount` is a range condition.

ESR is a guideline, not a universal rule. Selectivity and the actual workload can justify a different order. Validate index choices using query plans and representative data.

### C. Multikey index

A multikey index is used when the indexed field contains an array.

```javascript
db.products.insertMany([
    {
        name: "Laptop",
        tags: ["electronics", "computer", "work"]
    },
    {
        name: "Phone",
        tags: ["electronics", "mobile"]
    },
    {
        name: "Headphones",
        tags: ["electronics", "audio"]
    }
]);
```

Query an array value:

```javascript
db.products.find({
    tags: "electronics"
});
```

Create an index:

```javascript
db.products.createIndex({
    tags: 1
});
```

MongoDB automatically makes this a multikey index because `tags` is an array. The index stores entries for array values and references the documents that contain them.

**Real-world use cases:** Product tags, skills in a candidate profile, categories, and interests.

### D. Unique index

A unique index prevents duplicate values for the indexed key.

```javascript
db.users.createIndex(
    {
        email: 1
    },
    {
        unique: true
    }
);
```

Insert a user:

```javascript
db.users.insertOne({
    name: "Aman",
    email: "aman@gmail.com"
});
```

Try inserting the same email again:

```javascript
db.users.insertOne({
    name: "Rahul",
    email: "aman@gmail.com"
});
```

MongoDB rejects the second insert with a duplicate-key error.

A compound unique index can prevent duplicate combinations:

```javascript
db.enrollments.createIndex(
    {
        studentId: 1,
        courseId: 1
    },
    {
        unique: true
    }
);
```

This prevents the same student from having duplicate enrolment records for the same course.

**Business use cases:** Unique emails, usernames, employee IDs, and student-course enrolment combinations.

### E. Partial index

A partial index includes only documents that satisfy a specified filter condition.

Suppose the application frequently displays paid orders:

```javascript
db.orders.createIndex(
    {
        createdAt: -1
    },
    {
        partialFilterExpression: {
            status: "PAID"
        },
        name: "paid_orders_index"
    }
);
```

Query:

```javascript
db.orders.find({
    status: "PAID"
}).sort({
    createdAt: -1
});
```

A partial index can reduce index storage and maintenance because documents that do not satisfy the filter are excluded. A query must include a condition compatible with the partial filter for MongoDB to safely use the index.

### F. TTL index

TTL means **Time To Live**. A TTL index automatically removes documents after a specified duration or when a specified expiration date is reached.

Example: temporary login sessions.

```javascript
db.sessions.createIndex(
    {
        expiresAt: 1
    },
    {
        expireAfterSeconds: 0
    }
);
```

Insert a session that expires approximately one minute from now:

```javascript
db.sessions.insertOne({
    userId: "USER101",
    sessionToken: "TEMP_TOKEN",
    expiresAt: new Date(Date.now() + 60000)
});
```

MongoDB uses a background process to remove expired documents. Deletion is not guaranteed to happen at the exact expiration second. TTL indexes are single-field indexes.

**Business use cases:** Temporary sessions, OTP records, verification tokens, and expiring application events.

### G. Other index types to recognise

| Index type | Purpose |
|---|---|
| Text index | Basic text search on string fields. |
| Geospatial index | Queries involving geographical locations. |
| Hashed index | Hash-based indexing, also useful in hashed sharding designs. |
| Wildcard index | Indexing fields with dynamic or unpredictable names. |
| Sparse index | Includes documents that contain the indexed field. |
| Hidden index | Keeps an index maintained but hides it from the query planner so its effect can be tested. |

Students should recognise these index types and understand their use cases. They do not need to master all of them in an introductory indexing lesson.

## 5. Query optimisation using `explain()`

Creating an index is easy. Knowing whether MongoDB is actually using that index is what matters.

MongoDB provides `explain()` to inspect query execution plans.

### Step 1 — Run a query

```javascript
db.orders.find({
    customerId: "CUST501"
});
```

### Step 2 — Inspect execution statistics

```javascript
db.orders.find({
    customerId: "CUST501"
}).explain("executionStats");
```

### Step 3 — Understand the important fields

| Field | Meaning |
|---|---|
| `stage` | Execution stage, such as `COLLSCAN` or `IXSCAN`. |
| `nReturned` | Number of documents returned. |
| `totalDocsExamined` | Number of document examinations. |
| `totalKeysExamined` | Number of index entries examined. |
| `executionTimeMillis` | Reported execution time in milliseconds. |

`COLLSCAN` indicates a collection scan. `IXSCAN` indicates an index scan. `totalDocsExamined` and `totalKeysExamined` help explain the amount of work performed.

### Step 4 — Create an index

```javascript
db.orders.createIndex({
    customerId: 1
});
```

### Step 5 — Run the same query again

```javascript
db.orders.find({
    customerId: "CUST501"
}).explain("executionStats");
```

Compare the plans and statistics:

- Did the winning plan use an index?
- Did the number of documents examined reduce?
- How many index entries were examined?
- How many documents were returned?
- Is the index appropriate for the query?

**Important:** The execution time does not always have to decrease on a tiny dataset. The query planner may reasonably choose a collection scan for a small collection. Document and index examination statistics are useful for understanding the plan.

## 6. Complete indexing practical lab

This lab creates 10,000 order documents so students can observe the difference between collection scans and index scans.

### Step 1 — Create a practice database

```javascript
use mongo_index_lab
```

### Step 2 — Generate 10,000 orders

```javascript
const statuses = [
    "PLACED",
    "PAID",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED"
];

for (let batch = 0; batch < 10; batch++) {

    const orders = [];

    for (let i = 0; i < 1000; i++) {

        const n = batch * 1000 + i;

        orders.push({
            orderNo: `ORD-${n + 1}`,

            customerId:
                `CUST-${String((n % 250) + 1).padStart(3, "0")}`,

            status: statuses[n % statuses.length],

            totalAmount: 100 + ((n * 37) % 9900),

            createdAt: new Date(
                Date.now() - n * 60000
            ),

            items: [
                {
                    sku: `SKU-${String((n % 100) + 1).padStart(3, "0")}`,
                    quantity: (n % 4) + 1
                }
            ]
        });
    }

    db.orders.insertMany(orders);
}
```

### Step 3 — Check the document count

```javascript
db.orders.countDocuments();
```

Expected result: `10000`.

### Step 4 — Run a query before indexing

```javascript
db.orders.find({
    customerId: "CUST-043"
}).explain("executionStats");
```

### Step 5 — Create an index

```javascript
db.orders.createIndex({
    customerId: 1
});
```

### Step 6 — Run the same query again

```javascript
db.orders.find({
    customerId: "CUST-043"
}).explain("executionStats");
```

### Step 7 — Create a compound index

```javascript
db.orders.createIndex({
    customerId: 1,
    status: 1,
    createdAt: -1
});
```

### Step 8 — Test a business query

```javascript
db.orders.find({
    customerId: "CUST-043",
    status: "PAID"
}).sort({
    createdAt: -1
}).limit(5).explain("executionStats");
```

### Step 9 — Check index information

```javascript
db.orders.getIndexes();
```

### Step 10 — Check index usage

```javascript
db.orders.aggregate([
    {
        $indexStats: {}
    }
]);
```

## 7. Common indexing mistakes

| Mistake | Why it is problematic |
|---|---|
| Creating an index on every field | Increases storage and write overhead. |
| Ignoring compound index order | May prevent efficient use for common queries. |
| Creating indexes without studying queries | Unnecessary indexes may not improve workload performance. |
| Ignoring write-heavy workloads | Inserts and updates must maintain relevant indexes. |
| Assuming an index is always used | The query planner chooses the plan it estimates to be best. |
| Ignoring index usage | Unnecessary indexes remain costly to maintain. |

## 8. Indexing practice questions

1. What is an index and why do databases use it?
2. What is the difference between `COLLSCAN` and `IXSCAN`?
3. What is the default index created by MongoDB?
4. What is the difference between single-field and compound indexes?
5. Why does field order matter in a compound index?
6. Explain the ESR guideline.
7. What is a multikey index?
8. How does a unique index prevent duplicate values?
9. What is a partial index?
10. What is a TTL index?
11. What is a covered query?
12. How do you inspect query execution statistics?
13. Why can too many indexes become a problem?
14. Does creating an index guarantee MongoDB will use it?

---

# Part 2 — MongoDB Transactions

## 1. Why do we need transactions?

Consider a banking application with two accounts:

- Asha has ₹5,000.
- Ravi has ₹2,000.

Asha wants to transfer ₹500 to Ravi.

The application must:

1. Deduct ₹500 from Asha's account.
2. Add ₹500 to Ravi's account.
3. Store the transfer history.

Now imagine that the first operation succeeds but the second operation fails. Money has been deducted from Asha, but Ravi has not received it. The application is left in an inconsistent business state.

We need a mechanism that guarantees that all required database operations are committed together or that none of their uncommitted changes are retained.

That mechanism is called a **transaction**.

MongoDB supports multi-document ACID transactions across documents, collections, databases, and sharded clusters.

## 2. What is a transaction?

A transaction is a group of database operations treated as one logical unit of work.

There are two possible outcomes:

- **Commit:** All included operations succeed and their changes are committed.
- **Abort:** The transaction is aborted and its uncommitted changes are discarded.

For the bank transfer:

```text
Debit Account A
Credit Account B
Insert Transfer Record
```

If the credit operation fails, the debit should also be rolled back when both are part of the same transaction.

## 3. Understanding ACID properties

ACID stands for Atomicity, Consistency, Isolation, and Durability.

### A. Atomicity

Either all operations in the transaction are committed, or none of the transaction's changes are committed.

Example:

```text
Debit Account A
Credit Account B
Insert Transfer Record
```

If the credit operation fails and the transaction is aborted, the debit is also rolled back.

### B. Consistency

A transaction should preserve the application's data rules.

Examples:

- An account balance should not become negative when overdrafts are not allowed.
- An order should not be marked completed unless its required conditions are met.
- Inventory should not fall below zero.

Transactions help enforce these rules when combined with validation and conditional updates.

### C. Isolation

Concurrent operations should not observe uncommitted transaction changes as if they were committed data.

For example, while a bank transfer is in progress, another operation should not see a partially committed transfer state.

MongoDB provides read concern and write concern options that affect consistency and durability guarantees.

### D. Durability

Once a transaction is successfully committed, its changes are persisted according to the configured write concern.

For example:

```javascript
{
    w: "majority"
}
```

This requests acknowledgement that the write has been applied to a majority of voting replica-set members.

**Important:** ACID properties apply to database operations. They do not automatically roll back external actions such as an email or a payment-gateway request.

## 4. Single-document atomicity

Before using transactions, understand an important MongoDB feature: **single-document atomicity**.

MongoDB guarantees that a write operation affecting one document is atomic. Updating multiple fields in one document is part of the same atomic operation.

Example document:

```javascript
{
    _id: 101,
    productName: "Laptop",
    stock: 10,
    reserved: 2
}
```

Update two fields atomically:

```javascript
db.products.updateOne(
    {
        _id: 101
    },
    {
        $inc: {
            stock: -1,
            reserved: 1
        }
    }
);
```

Both field modifications are part of one atomic document update.

Now consider an update across multiple documents:

```javascript
db.products.updateMany(
    {
        category: "Electronics"
    },
    {
        $inc: {
            stock: -1
        }
    }
);
```

Each individual document modification is atomic, but the entire `updateMany()` operation is not one atomic transaction across all matched documents. Other operations may interleave.

| Operation | Atomicity |
|---|---|
| Updating one document | Atomic |
| Updating multiple fields inside one document | Atomic |
| `updateMany()` across multiple documents | Each document update is atomic; the whole operation is not |
| Explicit multi-document transaction | All included operations commit or abort together |

### When is a transaction needed?

| Scenario | Transaction needed? |
|---|---|
| Updating a customer's name | No |
| Updating stock in one product document | No |
| Updating multiple fields inside one document | No |
| Deducting money from one account and crediting another | Yes, if both changes must succeed together |
| Creating an order and reserving inventory in separate documents when they must succeed together | Yes |
| Updating unrelated analytics counters | Usually not |
| Reading product information | No |

Good schema design can reduce the need for transactions. Do not introduce transactions just because multiple fields are being changed.

## 5. Transaction prerequisites

Multi-document transactions are supported on replica sets and sharded clusters. A standalone MongoDB server does not support multi-document transactions.

Students can practise transactions using:

- A MongoDB Atlas deployment configured as a replica set.
- A locally configured replica set.
- A sharded MongoDB deployment.

## 6. Transaction lifecycle in MongoDB

The lifecycle is:

1. Start a session.
2. Start a transaction.
3. Perform database operations using that session.
4. Commit if all operations succeed, or abort if an operation fails.
5. End the session.

Main `mongosh` methods:

```javascript
const session = db.getMongo().startSession();
```

```javascript
session.startTransaction();
```

```javascript
session.commitTransaction();
```

```javascript
session.abortTransaction();
```

```javascript
session.endSession();
```

## 7. Practical transaction lab — Banking application

### Step 1 — Create the database

```javascript
use banking_lab
```

### Step 2 — Create accounts

```javascript
db.accounts.insertMany([
    {
        accountId: "A100",
        owner: "Asha",
        balance: 5000
    },
    {
        accountId: "A200",
        owner: "Ravi",
        balance: 2000
    }
]);
```

### Step 3 — Create a transfer history collection

```javascript
db.transfers.insertMany([
    {
        transferId: "TXN-INITIAL",
        from: "SYSTEM",
        to: "A100",
        amount: 5000,
        status: "INITIAL"
    }
]);
```

### Step 4 — Check account balances

```javascript
db.accounts.find();
```

Expected starting balances:

| Account | Owner | Balance |
|---|---|---:|
| A100 | Asha | ₹5,000 |
| A200 | Ravi | ₹2,000 |

### Step 5 — Understand the problem without a transaction

Deduct money from Asha:

```javascript
db.accounts.updateOne(
    {
        accountId: "A100",
        balance: {
            $gte: 500
        }
    },
    {
        $inc: {
            balance: -500
        }
    }
);
```

Now attempt to credit an account that does not exist:

```javascript
db.accounts.updateOne(
    {
        accountId: "A999"
    },
    {
        $inc: {
            balance: 500
        }
    }
);
```

Check the balances:

```javascript
db.accounts.find();
```

Asha's balance is now ₹4,500, but Ravi's balance remains ₹2,000. The transfer is incomplete.

Reset Asha's balance for the next exercise:

```javascript
db.accounts.updateOne(
    {
        accountId: "A100"
    },
    {
        $set: {
            balance: 5000
        }
    }
);
```

### Step 6 — Implement a transaction that deliberately fails

The following example uses a non-existent recipient so students can observe rollback. It requires a replica-set-backed or sharded deployment.

```javascript
(function transferFunds() {

    const session = db.getMongo().startSession({
        readPreference: {
            mode: "primary"
        }
    });

    const bank = session.getDatabase("banking_lab");
    const amount = 500;

    try {

        session.startTransaction({
            readConcern: {
                level: "snapshot"
            },
            writeConcern: {
                w: "majority"
            }
        });

        // Step 1: Deduct from sender
        const debit = bank.accounts.updateOne(
            {
                accountId: "A100",
                balance: {
                    $gte: amount
                }
            },
            {
                $inc: {
                    balance: -amount
                }
            }
        );

        if (debit.matchedCount !== 1) {
            throw new Error(
                "Sender not found or insufficient balance"
            );
        }

        // Step 2: Try to credit the recipient
        const credit = bank.accounts.updateOne(
            {
                accountId: "A999"
            },
            {
                $inc: {
                    balance: amount
                }
            }
        );

        if (credit.matchedCount !== 1) {
            throw new Error(
                "Recipient account not found"
            );
        }

        // Step 3: Store transfer history
        bank.transfers.insertOne({
            transferId: "TXN-001",
            from: "A100",
            to: "A999",
            amount: amount,
            createdAt: new Date(),
            status: "COMPLETED"
        });

        session.commitTransaction();
        print("Transfer successful");

    } catch (error) {

        session.abortTransaction();
        print("Transaction aborted: " + error.message);

    } finally {

        session.endSession();

    }

})();
```

### Step 7 — Verify rollback

```javascript
db.accounts.find();
```

Asha should still have ₹5,000 because the debit was rolled back.

Check the transfer history:

```javascript
db.transfers.find({
    transferId: "TXN-001"
});
```

No `TXN-001` transfer record should have been committed.

### Step 8 — Make the transaction successful

Run the same transaction again, but replace the recipient account ID `A999` with `A200`. Also change the history record's `to` value to `A200`.

After the transaction succeeds, verify:

```javascript
db.accounts.find();
```

Expected balances:

| Account | Balance |
|---|---:|
| A100 — Asha | ₹4,500 |
| A200 — Ravi | ₹2,500 |

Verify the history:

```javascript
db.transfers.find({
    transferId: "TXN-001"
});
```

The completed transfer should now exist.

## 8. Transactions in Node.js using the native driver

Assume `client` is an already-connected `MongoClient`.

```javascript
const db = client.db("banking_lab");

async function transferMoney() {

    const session = client.startSession();
    const amount = 500;

    try {

        await session.withTransaction(async () => {

            // Debit the sender
            const debit = await db.collection("accounts").updateOne(
                {
                    accountId: "A100",
                    balance: {
                        $gte: amount
                    }
                },
                {
                    $inc: {
                        balance: -amount
                    }
                },
                {
                    session
                }
            );

            if (debit.matchedCount !== 1) {
                throw new Error(
                    "Sender not found or insufficient balance"
                );
            }

            // Credit the recipient
            const credit = await db.collection("accounts").updateOne(
                {
                    accountId: "A200"
                },
                {
                    $inc: {
                        balance: amount
                    }
                },
                {
                    session
                }
            );

            if (credit.matchedCount !== 1) {
                throw new Error("Recipient not found");
            }

            // Create transaction history
            await db.collection("transfers").insertOne(
                {
                    from: "A100",
                    to: "A200",
                    amount,
                    createdAt: new Date(),
                    status: "COMPLETED"
                },
                {
                    session
                }
            );

        }, {
            readConcern: {
                level: "snapshot"
            },
            writeConcern: {
                w: "majority"
            },
            readPreference: "primary"
        });

        console.log("Transfer completed successfully");

    } catch (error) {

        console.error("Transfer failed:", error.message);

    } finally {

        await session.endSession();

    }
}
```

The native Node.js driver's `withTransaction()` API runs the transaction callback and can retry certain transient transaction errors.

**Important:** A transaction callback may execute more than once when the driver retries a transaction. Do not directly send emails, charge external payment providers, or execute other non-database side effects inside that callback. Use an appropriate event/outbox or workflow design for those operations.

## 9. Transactions with Mongoose

Assume `Account` and `Transfer` are existing Mongoose models and `mongoose` has already been imported and connected.

```javascript
async function transferMoney() {

    const session = await mongoose.startSession();

    try {

        await session.withTransaction(async () => {

            const amount = 500;

            const debit = await Account.updateOne(
                {
                    accountId: "A100",
                    balance: {
                        $gte: amount
                    }
                },
                {
                    $inc: {
                        balance: -amount
                    }
                },
                {
                    session
                }
            );

            if (debit.matchedCount !== 1) {
                throw new Error("Insufficient balance or sender not found");
            }

            const credit = await Account.updateOne(
                {
                    accountId: "A200"
                },
                {
                    $inc: {
                        balance: amount
                    }
                },
                {
                    session
                }
            );

            if (credit.matchedCount !== 1) {
                throw new Error("Recipient not found");
            }

            await Transfer.create(
                [
                    {
                        from: "A100",
                        to: "A200",
                        amount,
                        status: "COMPLETED"
                    }
                ],
                {
                    session
                }
            );

        });

        console.log("Transaction successful");

    } catch (error) {

        console.error(error.message);

    } finally {

        await session.endSession();

    }
}
```

Every database operation belonging to the transaction must use the same session.

## 10. Advanced transaction concepts

| Concept | What students should understand |
|---|---|
| Session | A context that groups operations and carries transaction state. |
| `startTransaction()` | Starts a transaction. |
| `commitTransaction()` | Commits the transaction. |
| `abortTransaction()` | Discards uncommitted transaction changes. |
| Read Concern | Controls the consistency characteristics of reads. |
| Write Concern | Defines the level of acknowledgement requested for writes. |
| Read Preference | Controls which replica-set member handles reads. |
| Write Conflict | Occurs when concurrent operations conflict over data. |
| Retryable transaction | A transaction that may need to be retried after certain transient errors. |

For transactions, configuration is applied at the transaction level. Students should understand why read concern, write concern, and primary read preference matter.

## 11. Common transaction mistakes

1. Running multi-document transactions on a standalone MongoDB server.
2. Forgetting to pass the same session to every operation.
3. Forgetting to commit or abort.
4. Ignoring update results that match zero documents.
5. Keeping transactions open for unnecessarily long periods.
6. Performing external API calls inside a transaction callback.
7. Using transactions where a single-document atomic update is sufficient.
8. Assuming a transaction can reverse an external payment or email.

## 12. Transaction practice exercises

### Exercise A — Banking system

1. Create two bank accounts.
2. Transfer money between accounts.
3. Prevent transferring more money than the sender owns.
4. Insert a transfer history document.
5. Simulate a missing recipient.
6. Verify that the transaction aborts.
7. Verify that balances remain unchanged after rollback.
8. Execute a successful transfer.
9. Verify final balances and transaction history.
10. Explain why transactions are necessary in this design.

### Exercise B — E-commerce order placement

An e-commerce customer places an order. The application must:

- Check whether sufficient stock is available.
- Reduce inventory.
- Create the order document.
- Create an inventory movement record.
- Update the order status.

**Question:** Which operations should be grouped in a transaction, and which can happen independently?

Students should explain the business consistency requirement, not simply write `startTransaction()`.

---

# 3. Suggested teaching schedule

| Duration | Indexing | Transactions |
|---|---|---|
| 0–15 minutes | Why indexing is required | Why transactions are required |
| 15–35 minutes | Internal working and index basics | ACID and single-document atomicity |
| 35–65 minutes | Index types and compound indexes | Transaction lifecycle and prerequisites |
| 65–90 minutes | `explain()` and performance lab | Banking transaction practical |
| 90–110 minutes | Indexing challenges and interview questions | Node.js/Mongoose transaction integration |
| 110–120 minutes | Recap and assessment | Recap and assessment |

# 4. Final revision

**Indexing answers:** How can MongoDB find data efficiently?

**Transactions answer:** How can MongoDB make sure that related database changes succeed or fail together?

Both are essential for designing reliable, scalable database-backed applications.

# 5. Official documentation

- [MongoDB Index Fundamentals](https://www.mongodb.com/docs/manual/indexes/)
- [Creating and Managing Indexes](https://www.mongodb.com/docs/manual/indexes/create-index/)
- [Compound Indexes](https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/)
- [Explain Query Execution Plans](https://www.mongodb.com/docs/manual/reference/method/cursor.explain/)
- [MongoDB Transactions](https://www.mongodb.com/docs/manual/core/transactions/)
- [Transactions in Applications](https://www.mongodb.com/docs/drivers/node/current/fundamentals/transactions/)
- [Atomicity and Transactions](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/)
