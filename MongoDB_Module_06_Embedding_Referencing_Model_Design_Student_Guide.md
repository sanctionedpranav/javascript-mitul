# MongoDB Module 6: Embedding, Referencing & Model Design

> **Goal:** Learn how to convert business requirements into a sensible MongoDB document model.  
> **Environment:** MongoDB Shell (`mongosh`)  
> **Approach:** Understand the requirement → decide what belongs together → design documents → test with commands.

---

## 1. What is data modelling?

Data modelling is the process of deciding:

- What information the application needs to store.
- Which information belongs together.
- Which information should be stored in the same document.
- Which information should be stored in another collection.
- How documents will be connected and queried.

In MongoDB, the design of documents matters because MongoDB stores data as BSON documents. A document can contain simple fields, arrays, and nested documents.

### Example: A customer document

```javascript
{
  _id: ObjectId("65a000000000000000000001"),
  name: "Aarav Sharma",
  email: "aarav@example.com",
  age: 24,
  address: {
    city: "Delhi",
    state: "Delhi",
    pinCode: "110001"
  }
}
```

Here, `address` is a nested document inside the customer document.

### Why do we model before creating collections?

Imagine an online shopping application. It needs to store customers, products, orders, reviews, and payments.

If we start creating collections without understanding the relationships, we may end up with:

- Repeated information in many places.
- Documents that become unnecessarily large.
- Difficult queries.
- Unnecessary joins using `$lookup`.
- Data that becomes inconsistent after updates.

A good model is based on how the application uses the data, not only on the names of the entities.

---

## 2. Understand the basic MongoDB structure

### Database

A database contains collections.

### Collection

A collection contains related documents. It is broadly similar to a table in a relational database, but MongoDB documents in one collection do not have to follow an identical fixed structure.

### Document

A document stores data as field-value pairs.

### Nested document

A document can contain another document as a field.

### Array

A document can contain an array of values or an array of nested documents.

### Try these commands

Select or create a database:

```javascript
use model_design_demo
```

Insert a customer:

```javascript
db.customers.insertOne({
  name: "Aarav Sharma",
  email: "aarav@example.com",
  age: 24
})
```

Read the customer:

```javascript
db.customers.find()
```

Read the customer in a formatted layout:

```javascript
db.customers.find().pretty()
```

Insert a document containing a nested address:

```javascript
db.customers.insertOne({
  name: "Meera Verma",
  email: "meera@example.com",
  address: {
    street: "12 Park Road",
    city: "Delhi",
    state: "Delhi",
    pinCode: "110001"
  }
})
```

Find customers from Delhi:

```javascript
db.customers.find({
  "address.city": "Delhi"
})
```

**Important:** Use dot notation to access a nested field. For example, `"address.city"` means the `city` field inside the `address` document.

---

## 3. Two important ways to design relationships

MongoDB commonly represents relationships using:

1. **Embedding** — store related information inside the same document.
2. **Referencing** — store related information in a separate document and connect it using an identifier.

Neither approach is always better. The correct choice depends on the application's requirements and query patterns.

---

## 4. Embedding

Embedding means storing related data inside the parent document.

### Example: Customer and address

A customer's address is usually closely associated with that customer. The application may often need the customer and address together.

A possible model is:

```javascript
{
  _id: ObjectId("65a000000000000000000001"),
  name: "Aarav Sharma",
  email: "aarav@example.com",
  address: {
    street: "12 Park Road",
    city: "Delhi",
    state: "Delhi",
    pinCode: "110001"
  }
}
```

The address is embedded inside the customer document.

### Why embed the address?

- The address belongs to the customer in this example.
- The address is small and has a predictable structure.
- The application commonly reads customer details with the address.
- One query can retrieve both pieces of information.
- There is no need to retrieve a separate address document for this read.

### Try it in `mongosh`

```javascript
db.customers.insertOne({
  name: "Aarav Sharma",
  email: "aarav@example.com",
  address: {
    street: "12 Park Road",
    city: "Delhi",
    state: "Delhi",
    pinCode: "110001"
  }
})
```

Find the customer by city:

```javascript
db.customers.find({
  "address.city": "Delhi"
})
```

Update the customer's city:

```javascript
db.customers.updateOne(
  { email: "aarav@example.com" },
  { $set: { "address.city": "Noida" } }
)
```

Read the updated customer:

```javascript
db.customers.findOne({
  email: "aarav@example.com"
})
```

### When is embedding a good choice?

Embedding is often suitable when:

- The related data is small.
- The child data belongs to the parent.
- The data is commonly read together.
- The child data does not grow without a practical limit.
- The application does not need to manage the child data independently.

### When should we avoid embedding?

Avoid embedding when:

- The embedded array can grow indefinitely.
- The child records are frequently accessed independently.
- The same child record is shared by many parent records.
- Updating duplicated embedded information would be difficult.
- The document could become excessively large.

MongoDB has a maximum BSON document size of **16 MiB**. This is one reason why unbounded arrays should not be embedded in a single document.

---

## 5. Referencing

Referencing means storing related data in separate documents and connecting them through an identifier.

### Example: Customer and orders

A customer may place many orders over time.

A customer document can look like this:

```javascript
{
  _id: ObjectId("65a000000000000000000001"),
  name: "Aarav Sharma",
  email: "aarav@example.com"
}
```

An order document can store the customer's identifier:

```javascript
{
  _id: ObjectId("65b000000000000000000001"),
  customerId: ObjectId("65a000000000000000000001"),
  orderNumber: "ORD-1001",
  totalAmount: 2500,
  status: "Placed"
}
```

The `customerId` field connects the order to the customer.

### Why reference orders?

- A customer can have many orders.
- The number of orders can grow over time.
- Orders may need to be searched and managed independently.
- The application may need to retrieve orders without retrieving the full customer document.
- Keeping every order inside the customer document could cause unbounded growth.

### Try it in `mongosh`

First, insert a customer and capture the generated `_id`:

```javascript
const customerResult = db.customers.insertOne({
  name: "Aarav Sharma",
  email: "aarav@example.com"
})
```

Store the customer ID in a variable:

```javascript
const customerId = customerResult.insertedId
```

Insert two orders for the same customer:

```javascript
db.orders.insertMany([
  {
    customerId: customerId,
    orderNumber: "ORD-1001",
    totalAmount: 2500,
    status: "Placed"
  },
  {
    customerId: customerId,
    orderNumber: "ORD-1002",
    totalAmount: 1800,
    status: "Delivered"
  }
])
```

Find all orders belonging to that customer:

```javascript
db.orders.find({
  customerId: customerId
})
```

Find one order:

```javascript
db.orders.findOne({
  orderNumber: "ORD-1001"
})
```

**Note:** The variable `customerId` exists in the current `mongosh` session. If you open a new shell session, run a query to retrieve the customer ID again.

### When is referencing a good choice?

Referencing is often suitable when:

- A parent can have a large or unbounded number of child records.
- The related records are shared by multiple documents.
- The related records need independent querying or updating.
- The related records have their own lifecycle.
- Embedding would make the parent document excessively large.

---

## 6. How to decide: embed or reference?

Before choosing, ask these questions:

| Question | What it tells us |
|---|---|
| Does the child data belong only to one parent? | Strongly consider embedding. |
| Can the child data grow without a practical limit? | Consider referencing. |
| Is the data usually read with the parent? | Consider embedding. |
| Is the data shared by many parents? | Consider referencing. |
| Does the data need to be queried independently? | Consider referencing. |
| Must the historical value remain unchanged? | Consider storing a snapshot in the parent record. |
| Is the embedded data small and bounded? | Embedding may be suitable. |

### A practical decision rule

Do not decide only by asking, "Is this one-to-one or one-to-many?"

Also ask:

1. How will the application read the data?
2. How frequently will the related data change?
3. How many related records can exist?
4. Does the related data need to exist independently?
5. Does the application need the value as it was at a particular point in time?

---

## 7. Relationship examples from an online shopping application

### A. Customer and address — usually embed

A customer may have one current address in a simple application. The address is small and is commonly displayed with customer details.

```javascript
{
  name: "Aarav Sharma",
  email: "aarav@example.com",
  address: {
    city: "Delhi",
    pinCode: "110001"
  }
}
```

If the application must manage many addresses independently, such as home, office, and saved delivery addresses, the model may need an addresses array or a separate collection. The requirement determines the design.

### B. Customer and orders — usually reference

A customer can place many orders over time. Orders are independently searchable and their number can grow.

```javascript
{
  orderNumber: "ORD-1001",
  customerId: ObjectId("65a000000000000000000001"),
  totalAmount: 2500
}
```

### C. Order and order items — usually embed

An order usually needs to preserve the items that were purchased as part of that order.

```javascript
{
  orderNumber: "ORD-1001",
  items: [
    {
      productId: ObjectId("65c000000000000000000001"),
      productName: "Wireless Mouse",
      quantity: 2,
      priceAtPurchase: 750
    },
    {
      productId: ObjectId("65c000000000000000000002"),
      productName: "Keyboard",
      quantity: 1,
      priceAtPurchase: 1000
    }
  ],
  totalAmount: 2500
}
```

Why store `productName` and `priceAtPurchase` in the order?

Suppose the product price changes next month. The old order must still show the price the customer actually paid. The order therefore stores a snapshot of important purchase-time details.

The `productId` is still stored so the application can identify the original product.

### D. Product and category — usually reference

A category such as "Electronics" may be used by many products.

```javascript
{
  name: "Wireless Mouse",
  price: 750,
  categoryId: ObjectId("65d000000000000000000001")
}
```

The category can be stored separately:

```javascript
{
  _id: ObjectId("65d000000000000000000001"),
  name: "Electronics"
}
```

Referencing avoids copying the full category record into every product.

### E. Product and reviews — usually reference

A product may receive a large number of reviews. Reviews may need moderation, pagination, sorting, and independent querying.

A review document can look like this:

```javascript
{
  productId: ObjectId("65c000000000000000000001"),
  customerName: "Meera",
  rating: 5,
  comment: "Good quality and works well."
}
```

A separate `reviews` collection prevents an unbounded reviews array from continuously growing inside the product document.

---

## 8. Relationship types

Relationship types help us understand how records are connected. They do not automatically decide whether we must embed or reference.

### One-to-one (1:1)

One record is associated with one other record.

Example: One employee and one employee profile.

If the profile is small and usually read with the employee, it may be embedded.

```javascript
{
  employeeCode: "EMP-101",
  name: "Riya",
  profile: {
    designation: "Developer",
    department: "Engineering"
  }
}
```

### One-to-many (1:M)

One record is associated with many records.

Example: One customer can have many orders.

A customer may have a very large number of orders, so the orders are commonly stored in a separate collection with a `customerId` reference.

### Many-to-many (M:M)

Many records can be associated with many other records.

Example: Students can enroll in many courses, and each course can have many students.

An enrollment collection can represent this relationship:

```javascript
{
  studentId: ObjectId("65e000000000000000000001"),
  courseId: ObjectId("65f000000000000000000001"),
  enrolledAt: ISODate("2026-01-10T00:00:00Z"),
  status: "Active"
}
```

This also gives the application a place to store relationship-specific information such as enrollment date and status.

---

## 9. Hybrid modelling: use embedding and referencing together

Real applications frequently use a hybrid model. A document can contain embedded data and references at the same time.

### Example: Order document

```javascript
{
  orderNumber: "ORD-1001",

  customerId: ObjectId("65a000000000000000000001"),

  shippingAddress: {
    street: "12 Park Road",
    city: "Delhi",
    pinCode: "110001"
  },

  items: [
    {
      productId: ObjectId("65c000000000000000000001"),
      productName: "Wireless Mouse",
      quantity: 2,
      priceAtPurchase: 750
    }
  ],

  totalAmount: 1500,
  status: "Placed"
}
```

Why is this a hybrid model?

- `customerId` is a reference because the customer is managed separately.
- `shippingAddress` is embedded as an order-time snapshot.
- `items` are embedded because they are part of this order.
- Each item keeps `productId` as a reference to the product identity.
- `productName` and `priceAtPurchase` preserve the values relevant to the order.

The key idea is that a reference and a snapshot can be used together. A historical order should not silently change just because the current customer address or product price changes.

---

## 10. Reading referenced documents with `$lookup`

When related data is stored in separate collections, an aggregation pipeline can combine matching documents using `$lookup`.

Assume:

- `customers` contains customer documents.
- `orders` contains orders with a `customerId` field.

### Example `$lookup`

```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "customers",
      localField: "customerId",
      foreignField: "_id",
      as: "customerDetails"
    }
  }
])
```

### What do these fields mean?

| Field | Meaning |
|---|---|
| `from` | The collection to look into. |
| `localField` | The field in the current collection. |
| `foreignField` | The matching field in the other collection. |
| `as` | The name of the output array that stores matching documents. |

`$lookup` produces an array. Even when there is only one matching customer, the result is still stored as an array.

### Use `$unwind` to turn the array element into an object

```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "customers",
      localField: "customerId",
      foreignField: "_id",
      as: "customerDetails"
    }
  },
  {
    $unwind: "$customerDetails"
  }
])
```

### Important distinction

Embedding is a document design decision. `$lookup` is an aggregation operation used to retrieve matching data from another collection. `$lookup` does not mean that the original documents have been permanently merged or stored together.

---

## 11. Common model-design mistakes

### Mistake 1: Embedding an unlimited number of records

For example, storing every order ever placed inside one customer document can cause unbounded growth.

**Better approach:** Store orders in a separate collection and reference the customer.

### Mistake 2: Referencing everything

Creating a separate collection for every small piece of data can make common reads unnecessarily complicated.

**Better approach:** Embed small, bounded information that is normally read with its parent.

### Mistake 3: Duplicating shared information without a reason

Copying a category name into thousands of product documents can make updates difficult if the category name changes.

**Better approach:** Reference shared category data, unless there is a deliberate reason to keep a snapshot.

### Mistake 4: Forgetting historical values

An old order should not display a new product price after the price changes.

**Better approach:** Store the relevant purchase-time values inside the order.

### Mistake 5: Choosing a model without considering queries

A model may look neat but perform poorly for the application's common operations.

**Better approach:** Write down the important reads and writes before finalising the model.

### Mistake 6: Treating relationship type as the only decision factor

A one-to-many relationship does not always require referencing. A small, bounded list of child records may be a good candidate for embedding.

**Better approach:** Consider cardinality, growth, ownership, sharing, and access patterns together.

---

## 12. A repeatable process for designing MongoDB models

Use this process whenever you receive a new application requirement.

### Step 1: Understand the business requirement

Example:

"An online shopping application allows customers to place orders. Each order contains multiple products. Products belong to categories. Customers can review products."

### Step 2: Identify the entities

Possible entities:

- Customer
- Order
- Product
- Category
- Review

### Step 3: Identify the relationships

- One customer can place many orders.
- One order contains many order items.
- One product belongs to a category.
- One product can have many reviews.
- One customer can write many reviews.

### Step 4: Check growth and ownership

Ask:

- Can this list grow without a practical limit?
- Is the child record shared?
- Does the child need its own lifecycle?
- Is it usually read with its parent?

### Step 5: Choose embedding or referencing

For the example above:

| Data relationship | Possible design | Reason |
|---|---|---|
| Customer and current address | Embed | Small and commonly read together. |
| Customer and orders | Reference | Orders can grow and are independently queried. |
| Order and order items | Embed | Items belong to a specific order and are read with it. |
| Product and category | Reference | A category can be shared by many products. |
| Product and reviews | Reference | Reviews can grow and need independent management. |

### Step 6: Sketch the documents

Write example JSON documents before creating collections. This makes the structure easier to evaluate.

### Step 7: Test the important queries

Ask whether the model supports common operations:

- Find a customer's orders.
- Find all items in an order.
- Find products in a category.
- Find reviews for a product.
- Display an order with customer details.

### Step 8: Review indexes and growth

After identifying common queries, consider indexes on fields used for filtering and sorting. Also review whether arrays can grow beyond reasonable limits.

---

## 13. Mini practical exercise: Training institute

Imagine a training institute application.

It needs to manage:

- Students
- Trainers
- Courses
- Batches
- Enrollments
- Attendance
- Assignments

### Think about the design

| Requirement | Possible design | Reason |
|---|---|---|
| Student and a small profile | Embed | Profile details are commonly read with the student. |
| Student and enrollments | Reference | A student may enroll in multiple courses or batches over time. |
| Course and trainer | Reference | A trainer may teach multiple courses or batches. |
| Batch and attendance records | Usually reference | Attendance records grow over time and are queried independently. |
| Assignment and small fixed instructions | Embed | Instructions belong to the assignment. |
| Student submission and assignment | Reference | Submissions are separate records with their own status and lifecycle. |

These are starting points, not universal rules. A real design must be validated against the institute's exact requirements and queries.

### Example: Student document with an embedded profile

```javascript
db.students.insertOne({
  name: "Kabir Mehta",
  email: "kabir@example.com",
  profile: {
    city: "Delhi",
    education: "B.Tech"
  }
})
```

### Example: Course document

```javascript
db.courses.insertOne({
  name: "MongoDB Fundamentals",
  durationInWeeks: 4,
  level: "Beginner"
})
```

### Example: Enrollment referencing a student and a course

```javascript
const student = db.students.findOne({
  email: "kabir@example.com"
})

const course = db.courses.findOne({
  name: "MongoDB Fundamentals"
})

db.enrollments.insertOne({
  studentId: student._id,
  courseId: course._id,
  enrolledAt: new Date(),
  status: "Active"
})
```

### Read enrollments for the student

```javascript
db.enrollments.find({
  studentId: student._id
})
```

### Find the student and their enrollments using `$lookup`

```javascript
db.enrollments.aggregate([
  {
    $match: {
      studentId: student._id
    }
  },
  {
    $lookup: {
      from: "students",
      localField: "studentId",
      foreignField: "_id",
      as: "studentDetails"
    }
  },
  {
    $unwind: "$studentDetails"
  }
])
```

---

## 14. Practice questions

For each situation, decide whether you would embed or reference. Explain your reasoning.

1. A user has one small set of notification preferences.
2. A user can write thousands of comments over several years.
3. A blog post has a small set of fixed metadata fields.
4. A product can receive thousands of reviews.
5. An order contains a fixed set of items purchased at checkout.
6. Many products share the same category.
7. A student can attend many classes over a semester.
8. A course contains a small fixed set of learning objectives.

### Suggested reasoning

Do not answer using only "one-to-one" or "one-to-many." Explain:

- Whether the data is owned by or shared with the parent.
- Whether the data is bounded or can grow.
- Whether it is commonly read together.
- Whether it needs to be queried independently.
- Whether a historical snapshot is required.

---

## 15. Quick revision

| Concept | Meaning |
|---|---|
| Data modelling | Designing how application data will be stored and connected. |
| Embedding | Storing related data inside the same document. |
| Referencing | Connecting separate documents using identifiers. |
| Nested document | A document stored as a field inside another document. |
| Array of documents | Multiple embedded documents stored in an array. |
| `$lookup` | Aggregation stage that combines matching data from another collection. |
| `$unwind` | Aggregation stage that deconstructs an array into separate pipeline documents. |
| Snapshot | A copy of relevant values preserved at a particular point in time. |
| Access pattern | The way an application commonly reads or updates data. |
| Unbounded array | An array that can keep growing without a practical limit. |

### The core principle

**Embed data when it is small, bounded, belongs with the parent, and is commonly read together. Reference data when it is shared, independently managed, or can grow significantly. Use a hybrid model when the application needs both.**

Always validate the model against real business requirements and the queries the application must support.

---

## Useful `mongosh` commands used in this module

Select the database:

```javascript
use model_design_demo
```

Insert one document:

```javascript
db.collectionName.insertOne({
  name: "Example"
})
```

Insert multiple documents:

```javascript
db.collectionName.insertMany([
  { name: "Example 1" },
  { name: "Example 2" }
])
```

Read all documents:

```javascript
db.collectionName.find()
```

Read one document:

```javascript
db.collectionName.findOne({
  name: "Example"
})
```

Update a field:

```javascript
db.collectionName.updateOne(
  { name: "Example" },
  { $set: { status: "Active" } }
)
```

Delete one matching document:

```javascript
db.collectionName.deleteOne({
  name: "Example"
})
```

View collection names:

```javascript
show collections
```

**Reminder:** Replace `collectionName` and example values with the names and values required by your exercise.
