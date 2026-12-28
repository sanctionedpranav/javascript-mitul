# Module 7: Horizontal Scaling and MongoDB Sharding

## Student Learning Guide

This module explains how MongoDB distributes a large collection across multiple servers, how applications communicate with a sharded cluster, and why shard-key design has a major impact on performance.

The aim is not merely to memorise `sh.shardCollection()`. A developer should be able to explain **when sharding is needed, how a sharded cluster works, how to choose a shard key, and what can go wrong when the key is poorly designed**.

## Learning outcomes

By the end of this module, you should be able to:

1. Explain vertical scaling and horizontal scaling.
2. Distinguish replication from sharding.
3. Describe the roles of shards, `mongos`, and config servers.
4. Explain how MongoDB routes a query to the correct shard or shards.
5. Explain shard keys, cardinality, frequency, and monotonicity.
6. Compare ranged sharding and hashed sharding.
7. Explain chunks, range migrations, and the balancer.
8. Identify hotspots, jumbo chunks, and scatter-gather queries.
9. Create and inspect a sharded collection in a prepared sharded cluster.
10. Evaluate a shard-key choice against an application's read and write patterns.

## Prerequisites

Before starting this module, you should understand:

- MongoDB databases, collections, and documents.
- CRUD operations and query filters.
- Indexes, especially single-field and compound indexes.
- Replica sets, primary and secondary members, and elections.
- MongoDB connection strings and `mongosh`.

> **Important lab requirement:** Multi-shard demonstrations must run against a real sharded cluster. A standalone MongoDB server or an ordinary replica set is not a multi-shard cluster. Use a prepared lab cluster or a properly configured MongoDB Atlas sharded deployment. Connect `mongosh` to the cluster's `mongos` router, not directly to an individual shard.

---

# 1. Why do we need horizontal scaling?

Imagine an e-commerce platform that has grown from a small application to a large business. It now stores millions of customers, hundreds of millions of orders, product catalogues, inventory records, payment events, and customer activity records.

At the beginning, one database server may handle the workload. As traffic and data grow, that server can become a bottleneck.

A server has finite resources:

- CPU capacity.
- RAM.
- Disk capacity and I/O throughput.
- Network bandwidth.
- A practical limit on how much work it can process.

There are two broad ways to scale a database system.

## 1.1 Vertical scaling

Vertical scaling means increasing the resources of one machine.

For example:

- Upgrade from 8 GB RAM to 64 GB RAM.
- Add more CPU cores.
- Use faster storage.
- Increase disk capacity.
- Move to a larger database-server instance.

Illustrative example:

```text
Before:
CPU:       4 cores
RAM:       8 GB
Storage:   500 GB

After:
CPU:       32 cores
RAM:       256 GB
Storage:   4 TB
```

The same server now has more resources.

**Advantages:** comparatively simple architecture; the application continues connecting to one database endpoint; no need to distribute a collection across multiple shards.

**Limitations:** hardware has practical limits; larger machines can become expensive; one machine may remain the capacity bottleneck.

## 1.2 Horizontal scaling

Horizontal scaling means distributing the workload across multiple machines. Instead of making one server extremely powerful, we add more servers and divide the data and workload among them.

```text
                 APPLICATION
                      |
                    mongos
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
       SHARD 1     SHARD 2     SHARD 3
       Part A      Part B      Part C
```

Each shard stores a portion of the sharded collection's data. The cluster can use additional shards to increase storage capacity and distribute read and write workloads.

The numbers and data distribution in diagrams are illustrative. MongoDB does not guarantee that every shard will always contain exactly the same amount of data or handle exactly the same amount of traffic.

| Point | Vertical scaling | Horizontal scaling |
|---|---|---|
| Meaning | Increase resources on one machine | Add machines and distribute workload |
| Data placement | Usually remains on one database server | Divided across shards |
| Complexity | Lower | Higher |
| Capacity | Limited by practical machine limits | Can expand by adding machines |
| Main challenge | Single-machine capacity | Distribution, routing, balancing, and operations |

### When should an organisation consider sharding?

Sharding may be appropriate when:

- The dataset is too large for the storage capacity of one server.
- Query throughput exceeds the practical capacity of one server.
- Write throughput needs to be distributed.
- The working set does not fit efficiently in available memory.
- The application has predictable access patterns that can be supported by a suitable shard key.

**Important:** A large database does not automatically need sharding. First examine schema design, indexes, query patterns, hardware, caching, and workload. Sharding adds operational complexity and should be introduced for a measured scaling requirement.

---

# 2. Replication vs sharding

These concepts are related, but they solve different problems.

## 2.1 Replication

Replication maintains multiple copies of the same dataset on different members of a replica set.

```text
              REPLICA SET
                   |
          +--------+--------+
          |        |        |
          v        v        v
       PRIMARY  SECONDARY SECONDARY
       Copy A    Copy A    Copy A
```

The primary generally receives writes. Secondary members replicate the primary's operations through the oplog and can provide additional availability.

**Purpose: redundancy and high availability.** Replication does not mean that each replica-set member stores a different part of the collection. They maintain the same logical dataset.

## 2.2 Sharding

Sharding distributes portions of a collection's data across multiple shards.

```text
              SHARDED CLUSTER
                    |
          +---------+---------+
          |         |         |
          v         v         v
        SHARD 1   SHARD 2   SHARD 3
        Part A    Part B    Part C
```

**Purpose: distribute data storage and workload across multiple machines.**

## 2.3 MongoDB combines replication and sharding

In a typical production deployment, each shard is itself a replica set.

```text
                         APPLICATION
                              |
                              v
                            mongos
                              |
             +----------------+----------------+
             |                |                |
             v                v                v
          SHARD 1           SHARD 2           SHARD 3
          Replica Set       Replica Set       Replica Set
          +---------+       +---------+       +---------+
          | Primary |       | Primary |       | Primary |
          |Secondary|       |Secondary|       |Secondary|
          |Secondary|       |Secondary|       |Secondary|
          +---------+       +---------+       +---------+
```

This combines:

- Sharding for horizontal distribution.
- Replica sets for redundancy and availability within each shard.

| Concept | Main problem solved |
|---|---|
| Replication | What happens if a database member fails? |
| Sharding | What happens when one server cannot efficiently store or process the workload? |

**Interview question: Is replication the same as sharding?**

**Answer:** No. Replication maintains multiple copies of the same data for availability. Sharding partitions data across multiple shards for horizontal scaling. A production sharded cluster commonly uses replica sets for each shard.

---

# 3. Sharded cluster architecture

A MongoDB sharded cluster has three main component types:

1. Shards.
2. `mongos` query routers.
3. Config servers.

## 3.1 Shards

A shard stores a subset of the sharded collection's data. Together, the shards contain the sharded collection's data.

Important points:

- Each shard must be deployed as a replica set.
- Each shard stores only its assigned portion of the sharded data.
- Each shard can have its own primary and secondary members.
- Adding a shard can increase the cluster's storage and processing capacity.
- Applications should normally access cluster-level data through `mongos`, not by connecting directly to an individual shard.

## 3.2 `mongos` — query router

`mongos` is the query router. It acts as the entry point between an application and the sharded cluster.

The application sends a database request to `mongos`. The router uses the shard-key information and cluster metadata to determine where the operation should go.

Example, assuming `customerId` is the shard key:

```javascript
db.orders.find({
    customerId: "CUST-100"
});
```

MongoDB can use the shard-key value to identify the relevant shard or targeted set of shards. The router sends the request to the appropriate destination and returns the result to the application.

If the query does not include the shard key or a useful compound-key prefix, it may need to be sent to every shard. This is a broadcast or scatter-gather operation.

## 3.3 Config servers

Config servers store metadata and configuration information required by the sharded cluster.

Examples include:

- Which collections are sharded.
- Which shard key a collection uses.
- Chunk or range ownership information.
- Cluster configuration.
- Information used by routers to locate data.

The `mongos` router uses this metadata to understand where data belongs. Routers cache metadata rather than fetching the full metadata catalogue from config servers for every operation.

### Classic architecture

A traditional sharded cluster uses a Config Server Replica Set (CSRS). Config servers maintain cluster metadata; they are not the location for ordinary application collection data in this classic arrangement.

### MongoDB 8.0 note: Config Shard

Starting in MongoDB 8.0, MongoDB also supports a **config shard** deployment. In this architecture, the config-server role is combined with a shard replica set, so that deployment can store application data as well as cluster metadata.

A dedicated config-server replica set remains a valid architecture. Students should recognise both terms:

- **Dedicated config server:** stores cluster metadata.
- **Config shard:** stores metadata and application data.

Do not assume every MongoDB cluster uses a config shard. The deployment architecture determines which configuration is used.

## 3.4 Complete request flow

```text
                NODE.JS APPLICATION
                         |
                         | MongoDB query
                         v
                      MONGOS
                         |
                         | Uses routing metadata
                         v
                  CONFIG SERVER METADATA
                         |
                         | Determines shard ownership
                         v
              +----------+----------+
              |          |          |
              v          v          v
           SHARD 1    SHARD 2    SHARD 3
              |          |          |
              +----------+----------+
                         |
                         v
                    MONGOS
                         |
                         v
                    APPLICATION
```

This is a conceptual flow. The router caches metadata and does not need to fetch the entire metadata catalogue from config servers for every operation.

---

# 4. How does MongoDB route queries?

The shard key plays a central role in query routing. MongoDB can perform two broad types of operations.

## 4.1 Targeted operation

A targeted operation can be routed to one shard or a limited set of shards.

Assume the shard key is:

```javascript
{ customerId: 1 }
```

Query:

```javascript
db.orders.find({
    customerId: "CUST-100"
});
```

Because the query supplies the shard-key value, `mongos` can identify the relevant shard.

Advantages:

- Less unnecessary network traffic.
- Fewer shards need to perform work.
- Better opportunity for efficient query execution.

## 4.2 Broadcast or scatter-gather operation

Consider:

```javascript
db.orders.find({
    status: "PAID"
});
```

If `status` is not included in the shard key and the query provides no useful shard-key prefix, `mongos` may need to send the query to all shards, collect the responses, and merge the results.

```text
                  mongos
                    |
          +---------+---------+
          |         |         |
          v         v         v
        Shard 1   Shard 2   Shard 3
          |         |         |
          +---------+---------+
                    |
                    v
              Combined result
```

This is often called a scatter-gather query.

Imagine a cluster with 12 shards. A query that targets one shard may need only one shard to perform the main data lookup. A scatter-gather query may involve all 12 shards.

This does not mean every scatter-gather query is bad. Some analytics and reporting queries genuinely need data from many shards. The important point is to understand the cost and avoid accidental broadcasts for high-frequency application queries.

## 4.3 Compound shard-key prefixes

For a compound shard key:

```javascript
{
    tenantId: 1,
    customerId: 1
}
```

Queries containing the leading field or a useful prefix can help MongoDB target a subset of shards.

More specific query:

```javascript
db.orders.find({
    tenantId: "TENANT-10",
    customerId: "CUST-100"
});
```

A query containing only `customerId` does not provide the leading prefix in this example and may require broader routing.

---

# 5. What is a shard key?

A shard key is a field or combination of fields that MongoDB uses to distribute documents in a sharded collection.

Example document:

```javascript
{
    _id: ObjectId("65a123456789abcdef123456"),
    orderId: "ORD-1001",
    customerId: "CUST-100",
    region: "NORTH",
    status: "PAID",
    totalAmount: 4500,
    createdAt: new Date()
}
```

Possible shard-key candidates:

```javascript
{ customerId: 1 }
```

```javascript
{ region: 1, customerId: 1 }
```

```javascript
{ customerId: "hashed" }
```

```javascript
{ region: 1, customerId: "hashed" }
```

A shard key is an architectural decision. It affects:

- How evenly data is distributed.
- How inserts are distributed.
- Which shards execute common queries.
- Whether queries become targeted or broadcast.
- Whether the cluster can scale effectively.

A good shard key balances **data distribution** and **query targeting**.

---

# 6. Choosing a good shard key

MongoDB documentation highlights four important shard-key characteristics:

1. Cardinality.
2. Frequency.
3. Monotonicity.
4. Query patterns.

## 6.1 Cardinality

Cardinality means the number of distinct values a field contains.

### Low-cardinality example

```javascript
{ status: "PAID" }
```

Possible values might be:

```text
PLACED
PAID
SHIPPED
DELIVERED
CANCELLED
```

There are only a few distinct values. This is low cardinality.

If `status` is chosen as the only shard key, the number of distinct key values limits how finely the data can be partitioned. A large amount of data with the same key value cannot be divided into multiple chunks for different shards.

### High-cardinality example

```javascript
{ customerId: "CUST-1001" }
```

There may be millions of distinct customer IDs. This is high cardinality and provides more possible partition boundaries.

| Field | Example values | Cardinality |
|---|---|---|
| `status` | PAID, PLACED, CANCELLED | Low |
| `country` | IN, US, UK, JP | Low |
| `department` | HR, IT, SALES | Low |
| `customerId` | Millions of distinct IDs | High |
| `orderId` | Unique order identifiers | High |

**Important:** High cardinality alone does not guarantee even distribution. Frequency and monotonicity must also be considered.

## 6.2 Frequency

Frequency means how often a particular shard-key value occurs.

Suppose a collection stores social-media posts. One creator may have 80% of all posts, while the remaining posts are distributed among millions of other creators.

Illustrative distribution:

```text
USER-100       8,000,000 posts
USER-200          10,000 posts
USER-300           8,000 posts
USER-400           5,000 posts
Other users      100,000 posts
```

The field may have high cardinality overall, but one value occurs extremely frequently. That frequent value may become a hotspot.

A single shard-key value can belong to only one chunk at a time. If one value accounts for a huge volume, the corresponding data cannot be divided across multiple chunks using that same key value.

A compound key that adds a field with useful cardinality may help:

```javascript
{
    creatorId: 1,
    postId: 1
}
```

This may allow one creator's posts to be distributed across more than one key range. The final key must still be validated against real queries and the distribution of the data.

## 6.3 Monotonicity

A monotonically increasing value keeps moving in one direction.

Examples:

- Increasing timestamps.
- Auto-incrementing order numbers.
- Sequential numeric IDs.
- Increasing event sequence numbers.

Example values:

```text
100001
100002
100003
100004
100005
```

If range-based sharding uses a monotonically increasing key, newly inserted values tend to fall into the highest range. That can cause new writes to concentrate on the shard owning that range. This is called a write hotspot.

A hashed key can help distribute monotonically increasing values more evenly. A compound design may also help, depending on its structure and workload.

## 6.4 Query patterns

Shard-key selection must consider the application's most frequent queries.

Suppose the application frequently executes:

```javascript
db.orders.find({
    customerId: "CUST-100"
});
```

And:

```javascript
db.orders.find({
    customerId: "CUST-100",
    status: "PAID"
});
```

A shard key beginning with `customerId` may support these query patterns.

If most queries are:

```javascript
db.orders.find({
    region: "NORTH",
    customerId: "CUST-100"
});
```

a possible compound shard key is:

```javascript
{
    region: 1,
    customerId: 1
}
```

But if `region` has only four values and the application queries by `customerId` without region, this choice may limit distribution or cause scatter-gather operations.

A good shard key is selected using real workload data, not simply by choosing the field with the most unique values.

## 6.5 Shard-key selection checklist

Before selecting a shard key, ask:

- Does the field have enough distinct values?
- Are values distributed reasonably evenly?
- Does one value dominate the collection?
- Does the field increase or decrease monotonically?
- Do common queries include the shard key?
- Do common queries include a useful compound-key prefix?
- Will writes be distributed across shards?
- Can the application reliably provide the shard-key value?
- Is the value stable, or will it frequently change?
- Does the key support the intended data-retention and tenant-isolation model?

---

# 7. Poor shard-key examples

## Example 1: Sharding only by status

```javascript
{ status: 1 }
```

Why it is problematic:

- Very low cardinality.
- Most orders may share a small set of values.
- A large number of documents can share one value.
- Queries on customer IDs do not necessarily become targeted.
- Large values may lead to indivisible chunks.

Consider a compound key that reflects real query patterns and has sufficient cardinality.

## Example 2: Sharding by a monotonically increasing timestamp

```javascript
{ createdAt: 1 }
```

Why it may be problematic:

- New writes keep arriving at the highest key range.
- One shard can receive a disproportionate share of new writes.
- A high-throughput application can create a write hotspot.

A hashed key can help distribute monotonically increasing values, but it may make time-range queries less efficient to target.

## Example 3: Sharding only by country

```javascript
{ country: 1 }
```

Why it may be problematic:

- A limited number of possible values.
- Some countries may contain far more data than others.
- A few heavily used values may dominate the workload.

A compound key may improve cardinality, but it must also support the application's access patterns.

## Example 4: Choosing a key only because it is unique

A unique field may have high cardinality, but that does not automatically make it the best key.

A random order identifier may distribute writes well, but if all common queries search by `customerId`, the application may frequently need scatter-gather operations.

A good key must account for both distribution and queries.

---

# 8. Ranged sharding

Ranged sharding divides data into contiguous ranges based on the shard-key values. Values that are close together are likely to be placed within the same chunk or shard.

Example shard key:

```javascript
{ customerId: 1 }
```

Conceptual ranges:

```text
Shard 1: CUST-000001 to CUST-100000
Shard 2: CUST-100001 to CUST-200000
Shard 3: CUST-200001 to CUST-300000
```

These ranges are illustrative. MongoDB determines actual range boundaries based on the shard key and cluster operations.

## 8.1 How ranged sharding works

Suppose the shard key is:

```javascript
{ orderNumber: 1 }
```

The key space can be divided into ranges:

```text
Range 1: 1 to 100000
Range 2: 100000 to 200000
Range 3: 200000 to 300000
```

A query such as:

```javascript
db.orders.find({
    orderNumber: {
        $gte: 100000,
        $lt: 200000
    }
});
```

can target the range containing those values instead of necessarily querying every shard.

## 8.2 Advantages

- Supports efficient range queries when the shard key matches the query.
- Keeps nearby shard-key values within nearby ranges.
- Useful for workloads that frequently access ranges of values.
- Can support predictable data placement.

## 8.3 Disadvantages

- Monotonically increasing keys can create write hotspots.
- Low-cardinality keys restrict effective distribution.
- Skewed key frequencies can create uneven distribution.
- Queries that do not include the shard key may still require scatter-gather.

## 8.4 Example: Ranged sharding

Assume a sharded cluster is ready and `mongosh` is connected to `mongos`.

```javascript
use ecommerce
```

Create a supporting index:

```javascript
db.orders.createIndex({
    customerId: 1
});
```

Shard the collection:

```javascript
sh.shardCollection(
    "ecommerce.orders",
    {
        customerId: 1
    }
);
```

The value `1` indicates range-based sharding.

### Version note

Starting with MongoDB 6.0, you do not need to run `sh.enableSharding()` before `sh.shardCollection()`.

You may still see `sh.enableSharding()` in older tutorials. Do not copy old setup instructions without checking the MongoDB version being used.

---

# 9. Hashed sharding

Hashed sharding calculates a hash of the shard-key field's value.

Instead of distributing documents according to the original value order, MongoDB uses the computed hash value to determine the range and shard placement.

Example document field:

```javascript
{
    customerId: "CUST-100"
}
```

MongoDB calculates a hash value for the indexed field. The application does not need to calculate the hash itself.

## 9.1 Conceptual flow

```text
Original values:
CUST-100, CUST-101, CUST-102, CUST-103
                 |
                 v
             Hash function
                 |
                 v
Hashed values distributed across hash ranges
                 |
                 v
             Shard 1, 2, 3
```

The exact hash values are not shown because this is a conceptual illustration. Nearby original values do not necessarily remain nearby after hashing.

## 9.2 Example: Hashed sharding

Use a separate collection for this demonstration.

```javascript
use ecommerce
```

Create a hashed index:

```javascript
db.users.createIndex({
    userId: "hashed"
});
```

Shard the collection:

```javascript
sh.shardCollection(
    "ecommerce.users",
    {
        userId: "hashed"
    }
);
```

The value `"hashed"` tells MongoDB to use hashed sharding.

## 9.3 Advantages

- Helps distribute monotonically increasing or ordered key values.
- Can produce more even distribution when the chosen field has good cardinality.
- Can reduce hotspots caused by sequential key values.
- Equality queries on the hashed shard key can be targeted to a shard.

## 9.4 Disadvantages

- Nearby original values are not kept together.
- Range queries on the original shard-key field are less likely to be targeted to one shard.
- The router may need to broadcast range queries to multiple shards.
- It may not suit workloads that frequently query contiguous ranges.

## 9.5 Ranged vs hashed sharding

| Feature | Ranged sharding | Hashed sharding |
|---|---|---|
| Distribution | Based on original key ranges | Based on hashed key values |
| Nearby values | Likely to be in nearby ranges | Usually spread across hash space |
| Range queries | Often better supported | Often require broader routing |
| Equality queries | Can be targeted | Can be targeted |
| Monotonic insert pattern | Can cause a write hotspot | Often distributes inserts more evenly |
| Main consideration | Range locality and skew | Distribution versus range-query efficiency |

### When should you choose which?

Consider ranged sharding when:

- Range queries are frequent.
- The shard key has adequate cardinality and suitable frequency.
- The write pattern will not overload one range.
- Data locality is useful.

Consider hashed sharding when:

- Even distribution of inserts is important.
- The key is monotonically increasing.
- Equality lookups are common.
- Range queries on the original field are not the primary workload.

There is no universally best strategy. The correct choice depends on measured workload patterns.

---

# 10. Compound shard keys

A compound shard key contains multiple fields.

Example:

```javascript
{
    tenantId: 1,
    customerId: 1
}
```

This can help when one field alone has poor cardinality or does not support the application's query patterns.

Suppose an application stores orders for multiple organisations:

```javascript
{
    tenantId: "TENANT-10",
    customerId: "CUST-100",
    orderId: "ORD-1001",
    totalAmount: 4500
}
```

The application frequently queries:

```javascript
db.orders.find({
    tenantId: "TENANT-10",
    customerId: "CUST-100"
});
```

A possible shard key is:

```javascript
{
    tenantId: 1,
    customerId: 1
}
```

### Compound-key field order matters

The leading field is `tenantId`. Queries that provide `tenantId` can target a useful prefix of the compound shard key. Queries that only provide `customerId` do not provide that leading prefix.

Do not select field order randomly. Analyse the application's most common filters.

## 10.1 Compound hashed shard keys

MongoDB supports a compound shard key containing one hashed field.

Example:

```javascript
{
    region: 1,
    customerId: "hashed"
}
```

This combines a ranged prefix with a hashed field. It can be useful when the application needs a distribution strategy that balances locality and write distribution.

The exact design should be tested against the application's queries and zone requirements.

---

# 11. Chunks — how MongoDB partitions data

A chunk is a range of shard-key values assigned to a shard. MongoDB divides the shard-key space into non-overlapping ranges.

Each chunk has:

- An inclusive lower bound.
- An exclusive upper bound.
- An owning shard.

Example:

```text
Shard key: customerId

Chunk A:
[ CUST-000001, CUST-100001 )

Chunk B:
[ CUST-100001, CUST-200001 )

Chunk C:
[ CUST-200001, CUST-300001 )
```

The lower boundary is included; the upper boundary is excluded.

A chunk is a logical range of sharded data. It is not a physical file or a separate collection.

## 11.1 Why do chunks exist?

Chunks provide a unit of distribution. MongoDB can:

- Split a range into smaller ranges.
- Assign ranges to different shards.
- Move ranges from one shard to another.
- Update routing metadata when ownership changes.

## 11.2 Chunk size

The current MongoDB documentation lists a default range size of 128 MB. This setting can be changed, but chunk size is a configuration choice, not a guarantee that every chunk contains exactly that amount of physical data.

| Smaller ranges | Larger ranges |
|---|---|
| More granular distribution | Fewer ranges |
| Can make balancing more flexible | Fewer migrations may be needed |
| More frequent migrations may occur | Large ranges may be harder to distribute |
| More routing and metadata overhead | May allow more uneven distribution |

For most deployments, a slightly uneven distribution can be preferable to excessive migrations.

Do not teach students that a chunk is always exactly 128 MB. The configured range size is a target used in balancing and migration behaviour.

## 11.3 How are initial chunks created?

Initial distribution depends on whether the collection already contains data and whether it uses ranged or hashed sharding.

A simplified view of current documented behaviour:

| Collection state | Strategy | Initial behaviour |
|---|---|---|
| Populated collection | Ranged | One initial chunk covering the shard-key space; balancing can move ranges afterwards |
| Empty collection | Ranged | One initial empty chunk unless zone ranges are configured |
| Empty collection | Hashed | Initial hashed chunks are created and distributed across shards |
| Empty collection with zones | Zone configuration | Initial chunks can be created based on the zone ranges |

For an empty collection with hashed sharding and no zones, MongoDB's documented default is to create two chunks per shard during initial distribution. Exact behaviour can depend on version and configuration.

---

# 12. Chunk splitting

Chunk splitting divides one range into smaller ranges.

Before splitting:

```text
Chunk A:
[ 1, 100000 )
```

After splitting:

```text
Chunk A1:
[ 1, 50000 )

Chunk A2:
[ 50000, 100000 )
```

The split creates two separate ranges that can be managed and distributed independently.

### Why split chunks?

- A range grows beyond its configured range size.
- The cluster needs more granular distribution.
- A large range may need to be distributed across shards.
- The balancing process needs smaller ranges to manage data placement.

The smallest range that a chunk can represent is a single unique shard-key value.

### Splitting vs migration

- **Splitting** divides one chunk into smaller ranges.
- **Migration** moves a range from one shard to another.

A split does not automatically mean that data has moved to another shard.

---

# 13. Chunk migration

Chunk migration is the process of moving a range of data from one shard to another.

Imagine:

```text
Before migration:

Shard 1: Chunk A, Chunk B, Chunk C
Shard 2: Chunk D
```

The cluster detects that data distribution needs adjustment. It migrates Chunk C:

```text
After migration:

Shard 1: Chunk A, Chunk B
Shard 2: Chunk C, Chunk D
```

This is a simplified illustration.

## 13.1 How a migration works conceptually

A migration generally follows these steps:

1. The balancer requests a range migration.
2. The source shard remains responsible for the range while migration proceeds.
3. The destination shard prepares required indexes.
4. The destination shard copies the documents in the range.
5. The destination catches up with changes made during the copy.
6. Cluster metadata is updated to reflect the new ownership.
7. The source shard's old copies are removed after the required conditions are met.

The process is designed to maintain access to data while it is being migrated.

## 13.2 Migration is not free

Moving large ranges consumes:

- Network bandwidth.
- Disk I/O.
- CPU resources.
- Memory and cache resources.
- Time for copying and synchronisation.

Migration activity can affect application performance. MongoDB controls balancing instead of continuously moving ranges whenever there is a small difference.

---

# 14. The balancer

The balancer is a background process that manages data distribution across shards. It monitors sharded data distribution and migrates ranges when balancing thresholds are met. By default, the balancer is enabled.

## 14.1 Why do we need a balancer?

Suppose a cluster has three shards:

```text
Shard 1: 700 GB
Shard 2: 200 GB
Shard 3: 100 GB
```

This is an uneven distribution. When configured migration thresholds are reached, the balancer can move ranges from more heavily loaded shards to less heavily loaded shards.

The goal is to improve distribution while respecting configured zones. The balancer does not promise that every shard will always have exactly the same number of documents or the same amount of data.

## 14.2 Balancer responsibilities

- Monitor sharded data distribution.
- Determine when migration thresholds are reached.
- Coordinate range migrations.
- Respect zone constraints.
- Help distribute data when new shards are added.
- Help drain a shard when it is removed from the cluster.

## 14.3 Inspect balancer status

Run from a `mongos` connection:

```javascript
sh.getBalancerState();
```

Check whether the balancer is currently running:

```javascript
sh.isBalancerRunning();
```

Check cluster and chunk information:

```javascript
sh.status();
```

For detailed chunk information:

```javascript
sh.status(true);
```

The detailed output can be large for clusters with many chunks.

## 14.4 Start and stop the balancer

Start:

```javascript
sh.startBalancer();
```

Stop:

```javascript
sh.stopBalancer();
```

These are administrative controls. Do not stop the balancer as a routine performance fix. It may be temporarily disabled for maintenance or controlled operational work, but leaving it disabled for long periods can lead to poor data distribution.

---

# 15. Hotspots

A hotspot occurs when one shard or a small portion of the cluster receives a disproportionate amount of work.

Hotspots may be caused by:

- A monotonically increasing shard key.
- Very frequent values.
- Highly uneven tenant traffic.
- One very active customer or user.
- A shard key that does not distribute writes effectively.

## Example: Sequential order number

Suppose every new order receives an increasing number:

```text
100001
100002
100003
100004
100005
```

With ranged sharding on that field, the newest records tend to fall into the highest range. That range may be owned by one shard.

As a result, many new writes may go to the same shard.

```text
Shard 1: Old order ranges
Shard 2: Older order ranges
Shard 3: Newest order range  <--- write hotspot
```

### Ways to reduce hotspots

- Consider a hashed shard key for suitable monotonically increasing values.
- Consider compound shard-key designs.
- Analyse the frequency distribution.
- Avoid low-cardinality keys when they do not meet workload requirements.
- Test write distribution under realistic load.
- Monitor per-shard activity rather than checking only total cluster size.

A key that distributes records evenly may still produce a hotspot if nearly all application traffic targets one tenant or one partition.

---

# 16. Jumbo chunks

A jumbo chunk is a chunk that exceeds the configured chunk size but cannot be split further.

One common cause is a high-frequency value in the shard key.

## Example

Suppose the collection uses:

```javascript
{ status: 1 }
```

Imagine the data contains:

```text
PAID       10 million documents
PLACED      2 million documents
CANCELLED   1 million documents
```

The `PAID` value occurs very frequently. All documents with the exact same shard-key value must belong to one chunk at a time. MongoDB cannot split that single value into multiple chunks using the same shard key.

The chunk may become too large to migrate normally and may be marked jumbo.

## 16.1 Why are jumbo chunks problematic?

- The range may not be split automatically.
- The range can be difficult to migrate.
- A shard may retain an oversized concentration of data.
- The range can become a performance and scaling bottleneck.

## 16.2 How can jumbo chunks be addressed?

Possible approaches include:

1. Refine the shard key by adding a suffix field that increases granularity.
2. Reshard the collection using a more appropriate shard key.
3. Review whether one shard-key value is responsible for a disproportionate amount of data.
4. Review the query and write patterns that led to the original key choice.

Original key:

```javascript
{ status: 1 }
```

Possible refined key:

```javascript
{ status: 1, customerId: 1 }
```

This example illustrates the idea only. The final key must be designed for actual query patterns and data distribution.

A balancer cannot solve every jumbo-chunk problem. If the data cannot be split because all documents share the same shard-key value, the shard-key design itself may need to change.

---

# 17. Zones and zone sharding — introduction

Zones let administrators associate ranges of shard-key values with particular shards.

This can be useful when an organisation needs controlled data placement.

Possible use cases:

- Keeping some data closer to a particular application region.
- Isolating a category of data on selected shards.
- Assigning data to shards with different hardware characteristics.
- Supporting data-placement requirements based on shard-key ranges.

Conceptual example:

```text
Zone NORTH -> Shard 1 and Shard 2
Zone SOUTH -> Shard 3
```

A zone is based on shard-key ranges. It is not simply a label attached to a document.

Zones require careful shard-key planning because the balancer uses shard-key ranges to determine which shards can own the data. Students should understand the purpose of zones here; advanced zone configuration can be taught separately.

---

# 18. Practical lab: Shard an e-commerce collection

## Lab objective

Use a prepared sharded cluster to:

1. Connect through `mongos`.
2. Inspect cluster status.
3. Create sample collections and data.
4. Shard a collection using a ranged shard key.
5. Shard another collection using a hashed shard key.
6. Run targeted and broadcast-style queries.
7. Inspect shard distribution.
8. Understand what the balancer does.

## Important lab assumptions

- A sharded MongoDB cluster has already been created.
- At least two shards are available.
- Each shard is configured as a replica set.
- The config-server architecture has been configured.
- The `mongosh` connection string connects to a `mongos` router.
- The connected user has the required administrative permissions.

Do not run these commands against a standalone server.

## Step 1: Verify that the connection is through mongos

```javascript
db.adminCommand({
    hello: 1
});
```

When connected to `mongos`, the response includes:

```javascript
{
    msg: "isdbgrid"
}
```

You can also inspect the cluster:

```javascript
sh.status();
```

## Step 2: Select the database

```javascript
use ecommerce
```

## Step 3: Insert sample orders

```javascript
db.orders.insertMany([
    {
        orderId: "ORD-1001",
        customerId: "CUST-100",
        region: "NORTH",
        status: "PAID",
        totalAmount: 4500,
        createdAt: new Date("2026-01-01")
    },
    {
        orderId: "ORD-1002",
        customerId: "CUST-200",
        region: "SOUTH",
        status: "PLACED",
        totalAmount: 2500,
        createdAt: new Date("2026-01-02")
    },
    {
        orderId: "ORD-1003",
        customerId: "CUST-300",
        region: "WEST",
        status: "DELIVERED",
        totalAmount: 6000,
        createdAt: new Date("2026-01-03")
    },
    {
        orderId: "ORD-1004",
        customerId: "CUST-100",
        region: "NORTH",
        status: "PAID",
        totalAmount: 3200,
        createdAt: new Date("2026-01-04")
    },
    {
        orderId: "ORD-1005",
        customerId: "CUST-400",
        region: "EAST",
        status: "CANCELLED",
        totalAmount: 1500,
        createdAt: new Date("2026-01-05")
    }
]);
```

## Step 4: Create the supporting shard-key index

For a populated collection, create an index that supports the shard key before sharding.

```javascript
db.orders.createIndex({
    customerId: 1
});
```

## Step 5: Shard the orders collection using ranged sharding

```javascript
sh.shardCollection(
    "ecommerce.orders",
    {
        customerId: 1
    }
);
```

The `1` specifies a ranged shard key.

## Step 6: Inspect the sharded cluster

```javascript
sh.status();
```

For detailed chunk output:

```javascript
sh.status(true);
```

## Step 7: Run a query using the shard key

```javascript
db.orders.find({
    customerId: "CUST-100"
});
```

Because the query includes the shard-key value, MongoDB can target the relevant shard.

## Step 8: Run a query without the shard key

```javascript
db.orders.find({
    status: "PAID"
});
```

If `status` is not part of the shard key, the query may need to run across multiple shards.

## Step 9: Inspect query plans

```javascript
db.orders.find({
    customerId: "CUST-100"
}).explain("executionStats");
```

Compare it with:

```javascript
db.orders.find({
    status: "PAID"
}).explain("executionStats");
```

The exact explain output varies by MongoDB version and query plan. Inspect the shard information and winning plan rather than expecting a fixed output shape.

## Step 10: Inspect data distribution

```javascript
db.orders.getShardDistribution();
```

This command reports the collection's distribution across shards.

## Step 11: Inspect indexes

```javascript
db.orders.getIndexes();
```

## Step 12: Check the balancer

```javascript
sh.getBalancerState();
```

```javascript
sh.isBalancerRunning();
```

The cluster may not move data during a small lab because the collection is too small to trigger balancing thresholds. Do not assume that a few sample documents must appear on every shard.

---

# 19. Practical lab: Hashed sharding

Use a separate collection.

## Step 1: Insert user documents

```javascript
db.users.insertMany([
    {
        userId: "USER-1001",
        name: "Aman",
        city: "Delhi"
    },
    {
        userId: "USER-1002",
        name: "Priya",
        city: "Mumbai"
    },
    {
        userId: "USER-1003",
        name: "Rahul",
        city: "Pune"
    },
    {
        userId: "USER-1004",
        name: "Simran",
        city: "Jaipur"
    },
    {
        userId: "USER-1005",
        name: "Karan",
        city: "Chandigarh"
    }
]);
```

## Step 2: Create a hashed index

```javascript
db.users.createIndex({
    userId: "hashed"
});
```

## Step 3: Shard the collection

```javascript
sh.shardCollection(
    "ecommerce.users",
    {
        userId: "hashed"
    }
);
```

## Step 4: Query using equality

```javascript
db.users.find({
    userId: "USER-1001"
});
```

Equality on the hashed shard key can be targeted to the relevant shard.

## Step 5: Understand range-query trade-offs

```javascript
db.users.find({
    userId: {
        $gte: "USER-1001",
        $lt: "USER-2000"
    }
});
```

This is not equivalent to a range lookup over the original ordered values in ranged sharding. Hash values do not preserve the original order, so the router may need to contact multiple shards.

---

# 20. Practical exercise: Choose the shard key

For each scenario, choose a possible shard key and explain your reasoning. There can be more than one valid answer. The goal is to justify the design using cardinality, frequency, monotonicity, and query patterns.

## Scenario A: E-commerce orders

Documents:

```javascript
{
    orderId: "ORD-1001",
    customerId: "CUST-100",
    status: "PAID",
    createdAt: new Date(),
    totalAmount: 4500
}
```

Typical queries:

```javascript
db.orders.find({ customerId: "CUST-100" });
```

```javascript
db.orders.find({
    customerId: "CUST-100",
    status: "PAID"
});
```

Questions:

1. Would `status` be a good shard key?
2. Would `customerId` be a possible shard key?
3. Would a hashed `customerId` be appropriate?
4. What happens if one customer creates a very large percentage of all orders?

## Scenario B: IoT sensor readings

Documents:

```javascript
{
    sensorId: "SENSOR-100",
    recordedAt: new Date(),
    temperature: 32.5
}
```

Typical queries:

- Find a sensor's recent readings.
- Find readings across a date range.
- Store large volumes of new sensor data.

Questions:

1. What are the advantages of a time-based ranged key?
2. Could a monotonically increasing timestamp create a hotspot?
3. Would a compound key involving `sensorId` and time be worth evaluating?
4. Which queries should the shard key support?

## Scenario C: Multi-tenant SaaS application

Documents:

```javascript
{
    tenantId: "TENANT-100",
    userId: "USER-101",
    eventId: "EVENT-5001",
    eventType: "LOGIN",
    createdAt: new Date()
}
```

Typical queries:

- Fetch events for one tenant.
- Fetch events for a particular user in a tenant.
- Analyse event activity over time.

Questions:

1. Is `tenantId` alone sufficient?
2. Could one large tenant become a hotspot?
3. Would a compound key be useful?
4. How should the design support tenant-specific queries?

## Scenario D: Social-media posts

Documents:

```javascript
{
    postId: "POST-1001",
    creatorId: "USER-101",
    createdAt: new Date(),
    likes: 250
}
```

Typical queries:

- Find posts by creator.
- Find a user's feed.
- Retrieve recent posts.
- Retrieve posts from very popular creators.

Questions:

1. Could a popular creator produce a high-frequency shard-key value?
2. How could a compound key help?
3. Would a hashed creator ID solve every hotspot?
4. How should feed queries influence the design?

---

# 21. Sharding design review checklist

Use this checklist before accepting a proposed shard key.

### Data distribution

- [ ] The key has enough cardinality.
- [ ] Values are not extremely skewed.
- [ ] A single value will not dominate the collection.
- [ ] Monotonically increasing values have been evaluated.
- [ ] Write traffic can be distributed effectively.

### Query routing

- [ ] Common queries contain the shard key or a useful prefix.
- [ ] The application does not accidentally cause frequent scatter-gather queries.
- [ ] Range queries have been considered.
- [ ] Equality queries have been considered.
- [ ] Compound-key field ordering has been reviewed.

### Operational design

- [ ] Each shard uses a replica set.
- [ ] Applications connect through `mongos`.
- [ ] Config-server architecture is understood.
- [ ] Index requirements have been checked.
- [ ] Balancer activity can be monitored.
- [ ] Capacity and migration overhead have been considered.

---

# 22. Common sharding mistakes

| Mistake | Why it causes problems |
|---|---|
| Sharding too early | Adds distributed-system complexity before it is needed. |
| Selecting only a unique field | High cardinality alone does not guarantee good query targeting. |
| Choosing a low-cardinality field | Limits how effectively data can be split. |
| Ignoring frequency | A few dominant values can create bottlenecks. |
| Using a sequential ranged key without analysis | New writes may concentrate on one shard. |
| Ignoring application query patterns | Queries may become scatter-gather operations. |
| Assuming the balancer fixes every design problem | Jumbo chunks and hotspots can be caused by an unsuitable shard key. |
| Connecting the application directly to individual shards | Bypasses cluster-level routing and may return only part of the collection's data. |
| Assuming all shards have identical workloads | Data size and request volume may be uneven. |
| Treating chunk splitting and migration as the same thing | Splitting divides ranges; migration moves ranges between shards. |
| Assuming every chunk is exactly 128 MB | The configured range size is a target, not a guaranteed physical size. |

---

# 23. Production considerations

Sharding is a distributed architecture. Database design is only one part of production readiness.

A production deployment should consider:

1. **High availability:** Use replica sets for shards and the config-server role.
2. **Network design:** Ensure reliable, low-latency communication among cluster components.
3. **Security:** Configure authentication, role-based access, TLS, and network controls.
4. **Monitoring:** Track per-shard CPU, memory, disk, connections, query rates, and replication lag.
5. **Balancer health:** Monitor migrations and data distribution.
6. **Query design:** Prefer targeted operations for high-frequency application queries.
7. **Capacity planning:** Adding shards takes time to redistribute data.
8. **Backups:** Maintain and test backup and recovery procedures.
9. **Resharding strategy:** Understand how the shard key can be changed when the original design no longer meets workload requirements.
10. **Operational complexity:** Account for the additional cost of managing routers, config servers, shards, migrations, and distributed queries.

## Adding and removing shards

Adding a shard does not instantly redistribute all existing data equally. MongoDB needs to migrate ranges to the new shard. This can take time and consume resources.

Similarly, removing a shard requires draining its data and redistributing ranges before the shard can safely be removed.

Never shut down a shard's servers while the cluster is still draining it.

---

# 24. Interview questions and answers

### Q1. What is sharding?

Sharding is a method of distributing data across multiple machines. MongoDB uses it to support large datasets and high-throughput workloads.

### Q2. Why do we need sharding?

A single server has finite CPU, RAM, storage, and I/O capacity. Sharding allows data and workload to be distributed across multiple servers.

### Q3. What is the difference between replication and sharding?

Replication maintains copies of the same dataset for redundancy and availability. Sharding distributes different portions of a dataset across multiple shards for horizontal scaling.

### Q4. What is a shard?

A shard is a component of a sharded cluster that stores a subset of sharded data. In MongoDB, each shard must be deployed as a replica set.

### Q5. What is `mongos`?

`mongos` is the query router. It receives application requests and directs them to the relevant shard or shards.

### Q6. What are config servers?

Config servers store sharded-cluster metadata and configuration information used by the cluster.

### Q7. What is a shard key?

A shard key is a field or combination of fields used to determine how documents are distributed across shards.

### Q8. What is cardinality?

Cardinality refers to the number of distinct values in a shard-key field. A higher-cardinality key generally provides more opportunities to divide data into ranges.

### Q9. Is high cardinality alone enough for a good shard key?

No. Frequency, monotonicity, query patterns, and write distribution also matter.

### Q10. What is ranged sharding?

Ranged sharding divides data into contiguous ranges based on the original shard-key values.

### Q11. What is hashed sharding?

Hashed sharding uses a hash of a shard-key field to distribute documents across ranges of hash values.

### Q12. What is a hotspot?

A hotspot occurs when one shard or a small portion of the cluster receives a disproportionate amount of traffic or writes.

### Q13. Why can a timestamp be a poor ranged shard key?

A monotonically increasing timestamp can send most new inserts to the highest range, concentrating writes on the shard that owns that range.

### Q14. What is a chunk?

A chunk is a range of shard-key values assigned to a shard.

### Q15. What is chunk migration?

Chunk migration moves a range of data from one shard to another.

### Q16. What does the balancer do?

The balancer monitors sharded data distribution and migrates ranges when configured migration thresholds are reached.

### Q17. What is a jumbo chunk?

A jumbo chunk is larger than the configured chunk size but cannot be split further. A common cause is that many documents share a single shard-key value.

### Q18. What is scatter-gather?

Scatter-gather occurs when a query must be sent to multiple shards and the results are combined.

### Q19. Does adding more shards always improve performance?

No. A poor shard key, scatter-gather queries, uneven workload, network overhead, and migration activity can limit or reduce performance.

### Q20. Can a shard be removed from a cluster?

Yes, but it must be drained so that its data ranges can be redistributed safely before the shard is removed.

---

# 25. Final revision sheet

| Term | Meaning |
|---|---|
| Horizontal scaling | Adding machines and distributing workload |
| Vertical scaling | Increasing resources on one machine |
| Sharding | Distributing data across shards |
| Replica set | Multiple members maintaining the same dataset |
| Shard | Holds a subset of sharded data |
| `mongos` | Query router |
| Config server | Stores cluster metadata |
| Shard key | Determines data distribution |
| Cardinality | Number of distinct key values |
| Frequency | How often a key value occurs |
| Monotonicity | Whether values continuously increase or decrease |
| Ranged sharding | Partitioning by original key ranges |
| Hashed sharding | Partitioning by hashed key values |
| Chunk | A shard-key range assigned to a shard |
| Chunk splitting | Dividing one range into smaller ranges |
| Chunk migration | Moving a range between shards |
| Balancer | Background process that manages data distribution |
| Hotspot | Disproportionate workload on a shard or key range |
| Jumbo chunk | Oversized range that cannot be split |
| Scatter-gather | Querying multiple shards and combining results |
| Zone | A shard-key range associated with specific shards |

## The central lesson

A sharded database is not automatically fast just because it has multiple servers.

The quality of the shard key determines how effectively MongoDB can distribute data and route queries.

A good design balances three things:

1. **Distribution:** Data and writes should not concentrate on one shard.
2. **Query targeting:** Common application queries should identify the relevant shard or shards.
3. **Operational stability:** The cluster should avoid excessive migrations, hotspots, and indivisible jumbo chunks.

The most important skill is not knowing the command to shard a collection. It is being able to explain **why a particular shard key is suitable for a particular application's workload**.

---

# 26. Official MongoDB documentation

Use the official documentation to verify version-specific behaviour and explore advanced configurations.

1. [Sharding overview](https://www.mongodb.com/docs/manual/sharding/)
2. [Sharded cluster components](https://www.mongodb.com/docs/manual/core/sharded-cluster-components/)
3. [Choose a shard key](https://www.mongodb.com/docs/manual/core/sharding-choose-a-shard-key/)
4. [Shard keys](https://www.mongodb.com/docs/manual/core/sharding-shard-key/)
5. [Ranged sharding](https://www.mongodb.com/docs/manual/core/ranged-sharding/)
6. [Hashed sharding](https://www.mongodb.com/docs/manual/core/hashed-sharding/)
7. [Data partitioning with chunks](https://www.mongodb.com/docs/manual/core/sharding-data-partitioning/)
8. [Sharded cluster balancer](https://www.mongodb.com/docs/manual/core/sharding-balancer-administration/)
9. [Config servers](https://www.mongodb.com/docs/manual/core/sharded-cluster-config-servers/)
10. [Config shard in MongoDB 8.0+](https://www.mongodb.com/docs/manual/core/config-shard/)
11. [`sh.shardCollection()`](https://www.mongodb.com/docs/manual/reference/method/sh.shardcollection/)
12. [`sh.status()`](https://www.mongodb.com/docs/manual/reference/method/sh.status/)
13. [Zones](https://www.mongodb.com/docs/manual/core/zone-sharding/)
14. [Troubleshoot stuck chunk migrations](https://www.mongodb.com/docs/manual/troubleshooting/chunk-migrations-stuck/)

---

# End-of-module challenge

A video-streaming platform stores:

- Users.
- Videos.
- Watch history.
- Likes.
- Comments.
- Viewing events.
- Subscription activity.

The platform has millions of users and receives a very high number of events every day.

Design a preliminary sharding strategy.

Your answer must explain:

1. Which collection or collections might need sharding first, and why.
2. What query patterns should be measured before choosing a shard key.
3. Which candidate fields have high or low cardinality.
4. Whether any candidate fields have highly frequent values.
5. Whether any candidate fields grow monotonically.
6. Whether ranged or hashed sharding is more suitable for each workload.
7. How the application can avoid unnecessary scatter-gather queries.
8. What monitoring would help detect hotspots.
9. How jumbo chunks could occur.
10. What changes you would consider if the initial shard-key design failed.

There is no single correct shard-key answer without workload measurements. The quality of the design depends on how well the proposed solution supports the actual read patterns, write patterns, and data distribution.
