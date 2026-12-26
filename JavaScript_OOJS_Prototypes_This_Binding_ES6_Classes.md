# JavaScript OOJS: Prototypes, `this`, Inheritance and ES6 Classes

## Complete Practical Learning Notes

These notes cover seven connected JavaScript topics:

1. Prototype and the `prototype` property
2. Array prototype
3. `call()` (with `apply()` and `bind()`)
4. `this` binding
5. Prototype chaining
6. `__proto__` vs `prototype`
7. ES6 classes

The examples use a common **Employee Management System** so that each new concept builds on the previous one.

---

## Learning outcomes

By the end of these notes, you should be able to:

- Explain how JavaScript finds properties and methods through the prototype chain.
- Explain why methods can be shared between many instances.
- Describe where built-in array methods such as `map()` and `filter()` come from.
- Use `call()`, `apply()` and `bind()` to control a regular function's `this` value.
- Predict the value of `this` in common function-call situations.
- Build inheritance using constructor functions and `Object.create()`.
- Distinguish a constructor's `prototype` property from an object's internal `[[Prototype]]` link.
- Write reusable object-oriented code using ES6 classes, `extends` and `super`.
- Use static methods, getters, setters and private fields.

## Prerequisites

You should already be comfortable with:

- JavaScript functions and objects.
- Object literals and property access.
- Constructor functions and the `new` keyword.
- Arrays and array methods such as `map()`, `filter()` and `forEach()`.
- The basics of callbacks, Promises and `async`/`await`.

---

# 1. Prototype and the `prototype` Property

## 1.1 Why do we need prototypes?

Imagine that an application has hundreds of employees. Every employee has information such as a name and salary, and every employee can perform actions such as introducing themselves or displaying their details.

A simple object literal can represent one employee:

```javascript
const employee1 = {
    name: "Rahul",
    salary: 50000,

    greet() {
        console.log(`Hello, I am ${this.name}`);
    }
};
```

A second employee might be written like this:

```javascript
const employee2 = {
    name: "Amit",
    salary: 60000,

    greet() {
        console.log(`Hello, I am ${this.name}`);
    }
};
```

Both objects contain a separate `greet` function. Repeating the same behaviour for hundreds or thousands of objects is unnecessary.

JavaScript provides a prototype mechanism. Objects can share behaviour through another object called their **prototype**.

## 1.2 What is a prototype?

Every ordinary JavaScript object has an internal link called `[[Prototype]]`. This link points to another object, or to `null` when there is no further object in the chain.

When a property is requested from an object, JavaScript first checks the object itself. If the property is not found, JavaScript checks the object's prototype. It continues searching up the prototype chain until it finds the property or reaches `null`.

This mechanism is called **prototypal inheritance**.

> An object's prototype is not the same thing as the object itself. It is another object from which the object can inherit properties and methods.

## 1.3 Create a constructor function

A constructor function is a function conventionally named using PascalCase and called with `new` to create instances.

```javascript
function Employee(name, salary) {
    this.name = name;
    this.salary = salary;
}

const employee1 = new Employee("Rahul", 50000);
const employee2 = new Employee("Amit", 60000);
const employee3 = new Employee("Priya", 70000);

console.log(employee1);
console.log(employee2);
console.log(employee3);
```

Each call to `new Employee(...)` creates a separate object with its own `name` and `salary` properties.

## 1.4 Add a shared method to the prototype

```javascript
Employee.prototype.greet = function () {
    console.log(`Hello, I am ${this.name}`);
};

employee1.greet();
employee2.greet();
employee3.greet();
```

**Output:**

```text
Hello, I am Rahul
Hello, I am Amit
Hello, I am Priya
```

The `greet()` method is defined once on `Employee.prototype`. Each employee instance can use it through its prototype link.

### Check whether the method is shared

```javascript
console.log(employee1.greet === employee2.greet);
console.log(employee2.greet === employee3.greet);
```

**Output:**

```text
true
true
```

The objects are separate, but the method reference is the same.

### Check own properties

```javascript
console.log(Object.hasOwn(employee1, "name"));
console.log(Object.hasOwn(employee1, "greet"));
console.log(Object.hasOwn(Employee.prototype, "greet"));
```

**Output:**

```text
true
false
true
```

- `name` is an own property of `employee1`.
- `greet` is not an own property of `employee1`.
- `greet` is an own property of `Employee.prototype`.

`Object.hasOwn()` checks only the object's own properties. It does not search the prototype chain.

## 1.5 Methods inside a constructor vs methods on the prototype

### Method defined inside the constructor

```javascript
function Employee(name, salary) {
    this.name = name;
    this.salary = salary;

    this.greet = function () {
        console.log(`Hello, I am ${this.name}`);
    };
}

const employee1 = new Employee("Rahul", 50000);
const employee2 = new Employee("Amit", 60000);

console.log(employee1.greet === employee2.greet);
```

**Output:**

```text
false
```

A new function is created for each instance because the function expression runs every time the constructor is called.

### Method defined on the prototype

```javascript
function Employee(name, salary) {
    this.name = name;
    this.salary = salary;
}

Employee.prototype.greet = function () {
    console.log(`Hello, I am ${this.name}`);
};

const employee1 = new Employee("Rahul", 50000);
const employee2 = new Employee("Amit", 60000);

console.log(employee1.greet === employee2.greet);
```

**Output:**

```text
true
```

The method is shared through the prototype.

### When should methods be placed on the prototype?

Use prototype methods when many instances need the same behaviour. Store instance-specific information, such as a name or salary, on each object. Store common behaviour, such as `greet()` or `calculateAnnualSalary()`, on the prototype.

## 1.6 Practical example: Product constructor

```javascript
function Product(name, price, stock) {
    this.name = name;
    this.price = price;
    this.stock = stock;
}

Product.prototype.getDetails = function () {
    return `${this.name} costs ₹${this.price}`;
};

Product.prototype.isAvailable = function () {
    return this.stock > 0;
};

const laptop = new Product("Laptop", 55000, 5);
const mouse = new Product("Mouse", 1000, 0);

console.log(laptop.getDetails());
console.log(laptop.isAvailable());
console.log(mouse.getDetails());
console.log(mouse.isAvailable());
```

**Output:**

```text
Laptop costs ₹55000
true
Mouse costs ₹1000
false
```

## 1.7 Useful prototype inspection tools

```javascript
function Employee(name) {
    this.name = name;
}

Employee.prototype.greet = function () {
    console.log(`Hello ${this.name}`);
};

const employee = new Employee("Rahul");

console.log(Object.getPrototypeOf(employee) === Employee.prototype);
console.log(Object.hasOwn(employee, "name"));
console.log(Object.hasOwn(employee, "greet"));
console.log("greet" in employee);
```

**Output:**

```text
true
true
false
true
```

`in` checks both the object and its prototype chain. `Object.hasOwn()` checks only the object itself.

---

# 2. Array Prototype

## 2.1 Where do array methods come from?

Arrays are objects in JavaScript. An array instance is linked to `Array.prototype`, which contains methods such as:

- `push()`
- `pop()`
- `map()`
- `filter()`
- `reduce()`
- `forEach()`
- `find()`
- `findIndex()`
- `includes()`
- `slice()`
- `splice()`
- `sort()`

These methods are shared through the array prototype rather than being copied into every array instance.

## 2.2 Inspect an array's prototype

```javascript
const numbers = [10, 20, 30];

console.log(Object.getPrototypeOf(numbers) === Array.prototype);
```

**Output:**

```text
true
```

Check where `map()` is found:

```javascript
console.log(numbers.map === Array.prototype.map);
console.log(Object.hasOwn(numbers, "map"));
console.log(Object.hasOwn(Array.prototype, "map"));
```

**Output:**

```text
true
false
true
```

## 2.3 How does method lookup work?

When JavaScript evaluates:

```javascript
numbers.push(40);
```

It looks for `push` on `numbers`. If it is not an own property, it searches `Array.prototype`, where the method is available.

The lookup is conceptually:

```text
numbers
  ↓
Array.prototype
  ↓
Object.prototype
  ↓
null
```

## 2.4 Instance methods vs static methods

An **instance method** is called on an array instance:

```javascript
const numbers = [1, 2, 3];

console.log(numbers.map(number => number * 2));
console.log(numbers.includes(2));
```

A **static method** is called on the `Array` constructor itself:

```javascript
console.log(Array.isArray(numbers));
console.log(Array.from("CAT"));
console.log(Array.of(10, 20, 30));
```

| Instance method | Static method |
|---|---|
| `numbers.map()` | `Array.isArray()` |
| `numbers.filter()` | `Array.from()` |
| `numbers.reduce()` | `Array.of()` |
| `numbers.includes()` | — |

## 2.5 Calling an array method directly through `Array.prototype`

```javascript
const numbers = [1, 2, 3];

const doubled = Array.prototype.map.call(
    numbers,
    number => number * 2
);

console.log(doubled);
```

**Output:**

```text
[2, 4, 6]
```

This works because `call()` invokes the `map` function with `numbers` as its `this` value.

This example connects Array prototypes with the next topic, `call()`.

## 2.6 Custom methods on Array.prototype — demonstration only

It is possible to add a custom method to `Array.prototype`:

```javascript
// Demonstration only. Avoid extending built-in prototypes in normal application code.
Array.prototype.lastItem = function () {
    return this[this.length - 1];
};

const numbers = [10, 20, 30];

console.log(numbers.lastItem());
```

**Output:**

```text
30
```

However, extending built-in prototypes in application code is generally discouraged. It can cause naming conflicts and unexpected behaviour with other code. Prefer a normal utility function or your own class.

## 2.7 Array prototype practice

Given:

```javascript
const marks = [50, 80, 90, 30, 70];
```

Complete these tasks:

1. Find all marks greater than or equal to 60.
2. Create a new array containing each mark increased by 5.
3. Calculate the average marks.
4. Find the highest mark.
5. Check whether any student scored below 35.
6. Check whether every mark is above 20.
7. Verify that `map` is available through `Array.prototype`.

**One possible solution:**

```javascript
const above60 = marks.filter(mark => mark >= 60);

const increasedMarks = marks.map(mark => mark + 5);

const average = marks.reduce((sum, mark) => sum + mark, 0)
    / marks.length;

const highest = Math.max(...marks);

const hasFailed = marks.some(mark => mark < 35);

const allAbove20 = marks.every(mark => mark > 20);

console.log(above60);
console.log(increasedMarks);
console.log(average);
console.log(highest);
console.log(hasFailed);
console.log(allAbove20);
console.log(marks.map === Array.prototype.map);
```

---

# 3. `call()`, `apply()` and `bind()`

## 3.1 The problem: Reusing a function with different objects

Suppose two employees need to use the same introduction function.

```javascript
const employee1 = {
    name: "Rahul",
    department: "Development"
};

const employee2 = {
    name: "Amit",
    department: "Testing"
};

function introduceEmployee() {
    console.log(`My name is ${this.name}`);
    console.log(`I work in ${this.department}`);
}
```

A regular function's `this` value depends on how the function is called. We can explicitly provide a `this` value with `call()`, `apply()` or `bind()`.

## 3.2 `call()`

`call()` invokes a function immediately, using the first argument as the function's `this` value. The remaining arguments are passed individually.

**Syntax:**

```javascript
functionName.call(thisValue, arg1, arg2, ...);
```

### Example 1: Use the same function with two employees

```javascript
introduceEmployee.call(employee1);
introduceEmployee.call(employee2);
```

**Output:**

```text
My name is Rahul
I work in Development
My name is Amit
I work in Testing
```

`introduceEmployee.call(employee1)` means: execute this function now and use `employee1` as `this` for this invocation.

### Example 2: `call()` with arguments

```javascript
function introduce(city, role) {
    console.log(`My name is ${this.name}`);
    console.log(`I work as a ${role}`);
    console.log(`I live in ${city}`);
}

const employee = {
    name: "Rahul"
};

introduce.call(employee, "Ludhiana", "Frontend Developer");
```

**Output:**

```text
My name is Rahul
I work as a Frontend Developer
I live in Ludhiana
```

The first argument is the `this` value. The other arguments match the function parameters.

## 3.3 Function borrowing

Function borrowing means using a function with an object other than the object from which the function might normally be called.

```javascript
function calculateBonus() {
    return this.salary * this.bonusPercentage / 100;
}

const employee1 = {
    name: "Rahul",
    salary: 50000,
    bonusPercentage: 10
};

const employee2 = {
    name: "Amit",
    salary: 60000,
    bonusPercentage: 15
};

console.log(calculateBonus.call(employee1));
console.log(calculateBonus.call(employee2));
```

**Output:**

```text
5000
9000
```

One reusable function works with two different objects.

## 3.4 `call()` with constructor functions

This example connects `call()` to constructor reuse.

```javascript
function Person(name, age) {
    this.name = name;
    this.age = age;
}

function Employee(name, age, department) {
    Person.call(this, name, age);
    this.department = department;
}

const employee = new Employee("Rahul", 25, "Development");

console.log(employee);
```

**Output conceptually:**

```javascript
{
    name: "Rahul",
    age: 25,
    department: "Development"
}
```

`Person.call(this, name, age)` runs the `Person` function with the current `Employee` instance as `this`. It initialises `name` and `age` on that same object.

**Important:** This reuses the parent's constructor logic. It does not establish prototype inheritance. Prototype inheritance must be set up separately.

## 3.5 `apply()`

`apply()` is similar to `call()`, but it receives the function arguments as an array or array-like object.

```javascript
function introduce(city, role) {
    console.log(`${this.name} works as ${role} in ${city}`);
}

const employee = {
    name: "Rahul"
};

introduce.apply(employee, ["Delhi", "Developer"]);
```

**Output:**

```text
Rahul works as Developer in Delhi
```

## 3.6 `bind()`

`bind()` does not execute the original function immediately. It returns a new function with a fixed `this` value. Arguments can also be pre-filled.

```javascript
function introduce(city, role) {
    console.log(`${this.name} works as ${role} in ${city}`);
}

const employee = {
    name: "Rahul"
};

const boundIntroduce = introduce.bind(employee);

boundIntroduce("Delhi", "Developer");
```

**Output:**

```text
Rahul works as Developer in Delhi
```

### Bind some arguments in advance

```javascript
const introduceRahul = introduce.bind(employee, "Delhi");

introduceRahul("Frontend Developer");
```

**Output:**

```text
Rahul works as Frontend Developer in Delhi
```

## 3.7 Comparison

| Method | Invokes immediately? | How arguments are supplied |
|---|---|---|
| `call()` | Yes | Individually |
| `apply()` | Yes | In an array or array-like object |
| `bind()` | No; returns a new function | Individually when the bound function is called; some can be pre-filled |

## 3.8 Practice: Salary calculator

Create a reusable function that uses `this.basicSalary` and `this.bonus` to calculate total salary.

Create at least three employee objects and use `call()` to calculate the total salary for each employee.

Then create a bound version of the function for one employee using `bind()`.

---

# 4. Understanding `this` Binding

## 4.1 The most important rule

For **regular functions**, `this` is primarily determined by how the function is called, not merely by where the function is written.

Arrow functions are different: they do not create their own `this`. They capture `this` lexically from their surrounding scope.

## 4.2 Method invocation: `this` refers to the calling object

```javascript
const student = {
    name: "Amit",
    marks: 90,

    showDetails() {
        console.log(this.name);
        console.log(this.marks);
    }
};

student.showDetails();
```

**Output:**

```text
Amit
90
```

The method is invoked as `student.showDetails()`, so `this` refers to `student` during that call.

## 4.3 Standalone function invocation

Use strict mode to make the result predictable:

```javascript
"use strict";

function showThis() {
    console.log(this);
}

showThis();
```

**Output:**

```text
undefined
```

A regular function called without an object receiver has `this === undefined` in strict mode. In a non-strict classic script, the default `this` value is substituted with the global object.

JavaScript modules and class bodies use strict mode.

## 4.4 Explicit binding with `call()`

```javascript
"use strict";

function greet() {
    console.log(`Hello ${this.name}`);
}

const user = {
    name: "Rahul"
};

greet.call(user);
```

**Output:**

```text
Hello Rahul
```

The function is explicitly called with `user` as its `this` value.

## 4.5 Losing the method receiver

```javascript
"use strict";

const employee = {
    name: "Rahul",

    showName() {
        console.log(this.name);
    }
};

const show = employee.showName;

show();
```

In strict mode, this throws a `TypeError` because `show()` is now a standalone function call. It no longer has `employee` as its method receiver, so `this` is `undefined`.

### Fix using `bind()`

```javascript
const boundShow = employee.showName.bind(employee);

boundShow();
```

**Output:**

```text
Rahul
```

## 4.6 Constructor invocation: `this` refers to the new instance

```javascript
function Employee(name, salary) {
    this.name = name;
    this.salary = salary;
}

const employee1 = new Employee("Rahul", 50000);
const employee2 = new Employee("Amit", 60000);

console.log(employee1.name);
console.log(employee2.name);
```

**Output:**

```text
Rahul
Amit
```

When a function is invoked with `new`, `this` refers to the newly created object during constructor execution.

## 4.7 Arrow functions and lexical `this`

Arrow functions do not have their own `this`. They use `this` from the surrounding lexical scope.

```javascript
const team = {
    name: "Frontend Team",
    members: ["Rahul", "Amit", "Priya"],

    showMembers() {
        this.members.forEach(member => {
            console.log(this.name, member);
        });
    }
};

team.showMembers();
```

**Output:**

```text
Frontend Team Rahul
Frontend Team Amit
Frontend Team Priya
```

The arrow function uses the `this` from `showMembers()`. That method was called on `team`, so the surrounding `this` is `team`.

### Compare with a regular callback function

```javascript
"use strict";

const team = {
    name: "Frontend Team",
    members: ["Rahul", "Amit", "Priya"],

    showMembers() {
        this.members.forEach(function (member) {
            console.log(this.name, member);
        });
    }
};

team.showMembers();
```

This throws a `TypeError` in strict mode because the regular callback is invoked as a plain function by `forEach()` and has no `this` value supplied.

### Fix 1: Use an arrow function

```javascript
this.members.forEach(member => {
    console.log(this.name, member);
});
```

### Fix 2: Pass `this` as the second argument to `forEach()`

```javascript
this.members.forEach(function (member) {
    console.log(this.name, member);
}, this);
```

### Fix 3: Store `this` in a variable

```javascript
const self = this;

this.members.forEach(function (member) {
    console.log(self.name, member);
});
```

## 4.8 `this` in DOM event listeners

HTML:

```html
<button id="myButton">Click Me</button>
```

JavaScript:

```javascript
const button = document.getElementById("myButton");

button.addEventListener("click", function () {
    console.log(this);
});
```

For a regular function used as an event listener, `this` refers to the element on which the listener is registered (the event's `currentTarget`).

Compare with an arrow function:

```javascript
button.addEventListener("click", () => {
    console.log(this);
});
```

The arrow function does not receive `this` from the event listener. It inherits `this` from the surrounding scope.

## 4.9 Common `this` binding rules

| Situation | Example | `this` for a regular function |
|---|---|---|
| Default call in strict mode | `show()` | `undefined` |
| Method call | `user.show()` | `user` |
| Explicit call | `show.call(user)` | `user` |
| Constructor call | `new Employee()` | New instance |
| Bound function | `show.bind(user)()` | Bound object |
| Arrow function | `() => this.name` | Lexically inherited; no own `this` |

For regular functions, the common precedence is:

1. `new` binding.
2. Explicit binding (`call`, `apply`, `bind`).
3. Implicit method binding.
4. Default binding.

Arrow functions do not follow this regular-function binding model because their `this` is lexical.

---

# 5. Prototype Chaining

## 5.1 What is prototype chaining?

A prototype can itself have a prototype. JavaScript can therefore search through multiple linked objects when looking for a property.

This sequence of prototype links is called the **prototype chain**.

## 5.2 A simple example using object literals

```javascript
const person = {
    name: "Rahul",

    greet() {
        console.log(`Hello ${this.name}`);
    }
};

const employee = {
    department: "Development"
};

Object.setPrototypeOf(employee, person);

console.log(employee.department);
console.log(employee.name);
employee.greet();
```

**Output:**

```text
Development
Rahul
Hello Rahul
```

`employee` owns `department`. It does not own `name` or `greet`. JavaScript finds those properties on `person`, which is `employee`'s prototype.

```javascript
console.log(Object.hasOwn(employee, "name"));
console.log("name" in employee);
```

**Output:**

```text
false
true
```

`Object.hasOwn()` checks only own properties. The `in` operator checks the object and its prototype chain.

`Object.setPrototypeOf()` is useful for demonstration, but repeatedly changing an existing object's prototype is generally not recommended for performance-sensitive application code. Prefer setting the prototype when creating the object or using constructor/class inheritance.

## 5.3 Inheritance with constructor functions

We will build this relationship:

```text
Person
  ↓
Employee
  ↓
Developer
```

A Developer is an Employee, and an Employee is a Person.

### Step 1: Create Person

```javascript
function Person(name) {
    this.name = name;
}

Person.prototype.introduce = function () {
    console.log(`My name is ${this.name}`);
};
```

### Step 2: Create Employee

```javascript
function Employee(name, salary) {
    Person.call(this, name);
    this.salary = salary;
}

Employee.prototype = Object.create(Person.prototype);
Employee.prototype.constructor = Employee;

Employee.prototype.work = function () {
    console.log(`${this.name} is working`);
};
```

Two different operations are happening:

- `Person.call(this, name)` reuses the parent constructor's property-initialisation logic.
- `Object.create(Person.prototype)` makes `Employee.prototype` inherit from `Person.prototype`.

`Person.call()` alone would not create prototype inheritance.

### Step 3: Create Developer

```javascript
function Developer(name, salary, language) {
    Employee.call(this, name, salary);
    this.language = language;
}

Developer.prototype = Object.create(Employee.prototype);
Developer.prototype.constructor = Developer;

Developer.prototype.code = function () {
    console.log(`${this.name} is coding in ${this.language}`);
};
```

### Step 4: Create an instance

```javascript
const developer1 = new Developer(
    "Rahul",
    80000,
    "JavaScript"
);

developer1.introduce();
developer1.work();
developer1.code();
```

**Output:**

```text
My name is Rahul
Rahul is working
Rahul is coding in JavaScript
```

The Developer instance can access methods from `Developer.prototype`, `Employee.prototype` and `Person.prototype`.

## 5.4 Visual representation

```text
developer1
  Own properties:
  name, salary, language
       |
       v
Developer.prototype
  code()
       |
       v
Employee.prototype
  work()
       |
       v
Person.prototype
  introduce()
       |
       v
Object.prototype
  toString(), hasOwnProperty(), etc.
       |
       v
null
```

The chain ends at `null`.

## 5.5 Method overriding and property shadowing

Suppose Developer needs a specialised version of `work()`.

```javascript
Developer.prototype.work = function () {
    console.log(`${this.name} is developing software`);
};

developer1.work();
```

**Output:**

```text
Rahul is developing software
```

JavaScript finds `work()` on `Developer.prototype` first. It does not continue searching for a method with the same name on `Employee.prototype`.

A property found closer to the instance takes precedence over a property with the same name farther up the prototype chain. This is commonly described as **shadowing**.

## 5.6 Verify the inheritance chain with `instanceof`

```javascript
console.log(developer1 instanceof Developer);
console.log(developer1 instanceof Employee);
console.log(developer1 instanceof Person);
console.log(developer1 instanceof Object);
```

**Output:**

```text
true
true
true
true
```

`instanceof` checks whether the constructor's `prototype` object appears in the instance's prototype chain.

## 5.7 Inspect each level of the chain

```javascript
console.log(Object.getPrototypeOf(developer1) === Developer.prototype);

console.log(
    Object.getPrototypeOf(Developer.prototype) === Employee.prototype
);

console.log(
    Object.getPrototypeOf(Employee.prototype) === Person.prototype
);

console.log(
    Object.getPrototypeOf(Person.prototype) === Object.prototype
);

console.log(Object.getPrototypeOf(Object.prototype));
```

**Output:**

```text
true
true
true
true
null
```

## 5.8 Prototype chaining practice: Vehicle → Car → ElectricCar

Create the following constructor hierarchy:

```text
Vehicle
  ↓
Car
  ↓
ElectricCar
```

Requirements:

- `Vehicle` has `brand` and a `start()` method.
- `Car` has `numberOfDoors` and a `drive()` method.
- `ElectricCar` has `batteryCapacity` and a `charge()` method.
- An `ElectricCar` instance must be able to use all three methods.
- Verify the chain using `instanceof` and `Object.getPrototypeOf()`.

---

# 6. `__proto__` vs `prototype`

These names look similar, but they refer to different things.

> **`prototype` is a property found on constructor functions. `[[Prototype]]` is an object's internal prototype link. `__proto__` is a legacy accessor that exposes that internal link.**

## 6.1 The constructor's `prototype` property

```javascript
function Employee(name) {
    this.name = name;
}

console.log(Employee.prototype);
```

A normal constructable function has a `prototype` property. When called with `new`, the newly created object's internal prototype is set to this `Employee.prototype` object.

## 6.2 The instance's prototype link

```javascript
const employee1 = new Employee("Rahul");

console.log(Object.getPrototypeOf(employee1) === Employee.prototype);
```

**Output:**

```text
true
```

The instance is internally linked to the constructor's prototype object.

## 6.3 What does `__proto__` show?

```javascript
console.log(employee1.__proto__ === Employee.prototype);
```

In ordinary environments, this evaluates to `true` because `__proto__` exposes the object's internal prototype link.

The recommended way to inspect the relationship is:

```javascript
console.log(
    Object.getPrototypeOf(employee1) === Employee.prototype
);
```

## 6.4 Comparison

| `prototype` | `__proto__` |
|---|---|
| A property of normal constructor functions | A legacy accessor that exposes an object's internal prototype link |
| Example: `Employee.prototype` | Example: `employee1.__proto__` |
| Used by `new` to set the new instance's prototype link | Historically used to inspect or change an object's prototype |
| Holds methods shared by instances | Reveals the prototype object linked to an instance |

## 6.5 Prototype chain experiment

```javascript
function Employee() {}

const employee = new Employee();

console.log(
    Object.getPrototypeOf(employee) === Employee.prototype
);

console.log(
    Object.getPrototypeOf(Employee.prototype) === Object.prototype
);

console.log(
    Object.getPrototypeOf(Object.prototype)
);
```

**Output:**

```text
true
true
null
```

A normal object created by this constructor has this chain:

```text
employee
  ↓
Employee.prototype
  ↓
Object.prototype
  ↓
null
```

### Important note about `__proto__`

`__proto__` is a legacy feature and should generally not be used in new application code. Prefer:

```javascript
Object.getPrototypeOf(object);
```

for inspection, and:

```javascript
Object.create(prototypeObject);
```

when creating an object with a particular prototype.

---

# 7. ES6 Classes

## 7.1 Why were classes introduced?

We can already create objects with constructor functions and prototype methods. But writing inheritance manually can become verbose.

ES6 introduced the `class` syntax, which provides a cleaner way to define constructors, methods and inheritance.

Classes still use JavaScript's prototype-based object model. They are not a separate classical inheritance engine.

## 7.2 Convert a constructor function into a class

### Constructor function approach

```javascript
function Employee(name, salary) {
    this.name = name;
    this.salary = salary;
}

Employee.prototype.showDetails = function () {
    console.log(this.name, this.salary);
};
```

### ES6 class approach

```javascript
class Employee {
    constructor(name, salary) {
        this.name = name;
        this.salary = salary;
    }

    showDetails() {
        console.log(this.name, this.salary);
    }
}
```

Create instances:

```javascript
const employee1 = new Employee("Rahul", 50000);
const employee2 = new Employee("Amit", 60000);

employee1.showDetails();
employee2.showDetails();
```

**Output:**

```text
Rahul 50000
Amit 60000
```

## 7.3 Understanding the class structure

```javascript
class Employee {
    constructor(name, salary) {
        this.name = name;
        this.salary = salary;
    }

    showDetails() {
        console.log(this.name, this.salary);
    }
}
```

- `class Employee` declares a class.
- `constructor()` runs when an instance is created with `new`.
- `this.name` and `this.salary` initialise instance properties.
- `showDetails()` defines an instance method.

## 7.4 Class methods are stored on the prototype

```javascript
const employee1 = new Employee("Rahul", 50000);
const employee2 = new Employee("Amit", 60000);

console.log(employee1.showDetails === employee2.showDetails);

console.log(
    Object.getPrototypeOf(employee1) === Employee.prototype
);

console.log(
    Object.hasOwn(Employee.prototype, "showDetails")
);
```

**Output:**

```text
true
true
true
```

Methods defined in the class body are placed on the class's prototype and are shared by instances.

## 7.5 Static methods

A static method belongs to the class itself rather than to its instances.

```javascript
class Employee {
    constructor(name, salary) {
        this.name = name;
        this.salary = salary;
    }

    showDetails() {
        console.log(this.name, this.salary);
    }

    static companyName() {
        return "Example Technologies";
    }
}

const employee = new Employee("Rahul", 50000);

console.log(Employee.companyName());
```

**Output:**

```text
Example Technologies
```

This works:

```javascript
Employee.companyName();
```

This does not:

```javascript
employee.companyName();
```

The instance does not inherit static methods from the class constructor.

## 7.6 Getters and setters

Getters and setters provide property-like access while allowing logic to run when a value is read or changed.

```javascript
class Product {
    constructor(name, price) {
        this.name = name;
        this._price = price;
    }

    get price() {
        return this._price;
    }

    set price(newPrice) {
        if (newPrice <= 0) {
            console.log("Price must be positive");
            return;
        }

        this._price = newPrice;
    }
}

const product = new Product("Laptop", 50000);

console.log(product.price);

product.price = 60000;
console.log(product.price);

product.price = -100;
console.log(product.price);
```

**Output:**

```text
50000
60000
Price must be positive
60000
```

`get price()` runs when `product.price` is read. `set price(value)` runs when `product.price` is assigned.

The leading underscore in `_price` is only a naming convention. It does not make the property private.

## 7.7 Private fields using `#`

Modern JavaScript classes support private fields using the `#` prefix.

```javascript
class BankAccount {
    #balance;

    constructor(owner, balance) {
        this.owner = owner;
        this.#balance = balance;
    }

    deposit(amount) {
        if (amount <= 0) {
            console.log("Invalid deposit");
            return;
        }

        this.#balance += amount;
    }

    getBalance() {
        return this.#balance;
    }
}

const account = new BankAccount("Rahul", 10000);

account.deposit(5000);

console.log(account.owner);
console.log(account.getBalance());
```

**Output:**

```text
Rahul
15000
```

Trying to access `account.#balance` outside the class is a syntax error. Private fields are enforced by JavaScript, unlike the underscore naming convention.

## 7.8 Class inheritance using `extends`

We will build the same hierarchy:

```text
Person
  ↓
Employee
  ↓
Developer
```

### Parent class: Person

```javascript
class Person {
    constructor(name, age) {
        this.name = name;
        this.age = age;
    }

    introduce() {
        console.log(`My name is ${this.name}`);
    }
}
```

### Child class: Employee

```javascript
class Employee extends Person {
    constructor(name, age, salary) {
        super(name, age);
        this.salary = salary;
    }

    work() {
        console.log(`${this.name} is working`);
    }
}
```

`extends` establishes the inheritance relationship.

`super(name, age)` invokes the parent constructor. In a derived class constructor, `super()` must run before accessing `this`.

### Another child class: Developer

```javascript
class Developer extends Employee {
    constructor(name, age, salary, language) {
        super(name, age, salary);
        this.language = language;
    }

    code() {
        console.log(`${this.name} is coding in ${this.language}`);
    }
}
```

### Create a Developer object

```javascript
const developer = new Developer(
    "Rahul",
    25,
    80000,
    "JavaScript"
);

developer.introduce();
developer.work();
developer.code();
```

**Output:**

```text
My name is Rahul
Rahul is working
Rahul is coding in JavaScript
```

The Developer instance can access methods from Developer, Employee and Person through its prototype chain.

## 7.9 Method overriding

A child class can provide its own implementation of a method inherited from its parent.

```javascript
class Developer extends Employee {
    constructor(name, age, salary, language) {
        super(name, age, salary);
        this.language = language;
    }

    introduce() {
        console.log(
            `I am ${this.name}, a ${this.language} developer`
        );
    }
}
```

Now:

```javascript
developer.introduce();
```

The Developer version is used because it is found earlier in the prototype chain.

## 7.10 Using `super` to call the parent method

Sometimes we want to extend the parent's behaviour instead of replacing it completely.

```javascript
class Developer extends Employee {
    constructor(name, age, salary, language) {
        super(name, age, salary);
        this.language = language;
    }

    introduce() {
        super.introduce();
        console.log(`I work with ${this.language}`);
    }
}
```

`super.introduce()` calls the parent version of the method.

## 7.11 Check inheritance using `instanceof`

```javascript
console.log(developer instanceof Developer);
console.log(developer instanceof Employee);
console.log(developer instanceof Person);
```

For an instance of `Developer`, all three expressions return `true` because the corresponding prototypes appear in its prototype chain.

---

# 8. Constructor Functions vs ES6 Classes

| Constructor function | ES6 class |
|---|---|
| `function Employee(name) { ... }` | `class Employee { ... }` |
| Initialisation statements are in the function body | Initialisation statements are in `constructor()` |
| Shared methods are added using `Employee.prototype.method = ...` | Shared methods are written inside the class body |
| Parent initialisation often uses `Parent.call(this, ...)` | Parent initialisation uses `super(...)` |
| Prototype inheritance is commonly set up with `Object.create()` | Inheritance is declared using `extends` |
| A regular function can be called without `new`, which may cause bugs | A class constructor must be called with `new` |

Classes are cleaner syntax for building constructor/prototype-based object systems. They retain JavaScript's prototype chain and add stricter rules, including strict-mode behaviour and restrictions on calling a class constructor without `new`.

---

# 9. Complete Practical Project: Employee Management System

This project combines objects, classes, `this`, inheritance, methods, static methods, private fields and polymorphic method overriding.

## 9.1 Requirements

Build a small company system where:

- Every person has a name and age.
- Every employee has a salary and department.
- A developer has a programming language.
- A manager has a team size.
- Each employee can introduce themselves.
- Developers can write code.
- Managers can conduct meetings.
- Employees can calculate their annual salary.
- An employee has a private employee ID.

## 9.2 Complete implementation

```javascript
class Person {
    constructor(name, age) {
        this.name = name;
        this.age = age;
    }

    introduce() {
        console.log(
            `Hi, I am ${this.name} and I am ${this.age} years old.`
        );
    }
}

class Employee extends Person {
    #employeeId;

    constructor(name, age, salary, department, employeeId) {
        super(name, age);
        this.salary = salary;
        this.department = department;
        this.#employeeId = employeeId;
    }

    showEmployeeDetails() {
        console.log("Name:", this.name);
        console.log("Department:", this.department);
        console.log("Salary:", this.salary);
        console.log("Employee ID:", this.#employeeId);
    }

    calculateAnnualSalary() {
        return this.salary * 12;
    }

    static companyName() {
        return "Example Technologies";
    }
}

class Developer extends Employee {
    constructor(name, age, salary, department, employeeId, language) {
        super(name, age, salary, department, employeeId);
        this.language = language;
    }

    writeCode() {
        console.log(
            `${this.name} is developing using ${this.language}`
        );
    }

    introduce() {
        super.introduce();
        console.log(`I work with ${this.language}`);
    }
}

class Manager extends Employee {
    constructor(name, age, salary, department, employeeId, teamSize) {
        super(name, age, salary, department, employeeId);
        this.teamSize = teamSize;
    }

    conductMeeting() {
        console.log(
            `${this.name} is managing a team of ${this.teamSize}`
        );
    }
}

const developer1 = new Developer(
    "Rahul",
    25,
    80000,
    "Engineering",
    "EMP101",
    "JavaScript"
);

const manager1 = new Manager(
    "Amit",
    32,
    120000,
    "Engineering",
    "EMP201",
    8
);

console.log("Company:", Employee.companyName());

developer1.introduce();
developer1.showEmployeeDetails();
developer1.writeCode();
console.log("Annual salary:", developer1.calculateAnnualSalary());

console.log("--- Manager ---");
manager1.introduce();
manager1.showEmployeeDetails();
manager1.conductMeeting();
```

The project demonstrates inheritance and shared behaviour. The private employee ID can only be accessed inside the `Employee` class body.

## 9.3 Project extension tasks

1. Create an `Intern` class extending `Employee`.
2. Give Intern an `internshipDuration` property and a `learn()` method.
3. Add a `bonus` property to Employee and calculate annual salary including the bonus.
4. Override `introduce()` in Developer and Manager.
5. Add a static method called `compareSalary(employeeA, employeeB)` to Employee.
6. Create an array containing Developer, Manager and Intern instances.
7. Loop over the array and call `introduce()` on each instance.
8. Add a method that returns a readable summary of each employee.
9. Use `instanceof` to identify each employee type.
10. Explain which methods are own properties and which methods are inherited.

---

# 10. Output-Prediction Challenges

Predict the output before executing each program.

## Challenge 1: Is the method an own property?

```javascript
function User(name) {
    this.name = name;
}

User.prototype.greet = function () {};

const user = new User("Rahul");

console.log(Object.hasOwn(user, "greet"));
console.log("greet" in user);
```

**Answer:**

```text
false
true
```

The method is inherited from `User.prototype`.

## Challenge 2: `call()`

```javascript
const user = { name: "Amit" };

function show() {
    return this.name;
}

console.log(show.call(user));
```

**Answer:**

```text
Amit
```

## Challenge 3: Array prototype

```javascript
const arr = [1, 2, 3];

console.log(Object.getPrototypeOf(arr) === Array.prototype);
```

**Answer:**

```text
true
```

## Challenge 4: Arrow function and `this`

```javascript
const team = {
    name: "Team A",

    run() {
        [1, 2].forEach(() => {
            console.log(this.name);
        });
    }
};

team.run();
```

**Answer:**

```text
Team A
Team A
```

The arrow callback inherits `this` from `run()`.

## Challenge 5: Prototype inheritance

```javascript
function Person() {}
function Developer() {}

Developer.prototype = Object.create(Person.prototype);
Developer.prototype.constructor = Developer;

const developer = new Developer();

console.log(developer instanceof Person);
```

**Answer:**

```text
true
```

`Person.prototype` appears in the developer object's prototype chain.

## Challenge 6: ES6 class method location

```javascript
class Product {
    show() {}
}

const product = new Product();

console.log(Object.hasOwn(product, "show"));
console.log(Object.hasOwn(Product.prototype, "show"));
```

**Answer:**

```text
false
true
```

Normal instance methods defined in a class body are placed on the class prototype.

---

# 11. Student Practice Assignments

## Level 1 — Prototype fundamentals

1. Create a `Student` constructor with `name` and `marks`.
2. Add a `showDetails()` method to `Student.prototype`.
3. Create five student objects.
4. Verify that the five objects share the same `showDetails()` method.
5. Compare `Object.hasOwn()` with the `in` operator.

## Level 2 — Array prototype

1. Inspect the prototype of an array.
2. Check whether `map()` is available through `Array.prototype`.
3. Invoke `Array.prototype.map.call()` on an array.
4. Explain the difference between `Array.isArray()` and `Array.prototype.map`.
5. Create a custom array utility function without changing `Array.prototype`.

## Level 3 — `call()`, `apply()` and `bind()`

1. Create an introduction function and invoke it with three different objects using `call()`.
2. Create a salary calculator that uses `this`.
3. Demonstrate the difference between `call()` and `apply()`.
4. Use `bind()` to create a function that remembers an employee object.
5. Reuse a Person constructor inside an Employee constructor using `Person.call(this, ...)`.

## Level 4 — `this` binding

1. Predict `this` in a method call.
2. Predict `this` in a standalone function in strict mode.
3. Extract a method and observe what happens to its `this` value.
4. Fix the extracted method using `bind()`.
5. Demonstrate lexical `this` using an arrow function inside a method.
6. Compare regular and arrow functions in a DOM event listener.

## Level 5 — Prototype chaining

1. Create Person → Employee → Developer constructors.
2. Use `Person.call()` for property initialisation.
3. Use `Object.create()` for prototype inheritance.
4. Add a method at every level of the chain.
5. Override a parent method in Developer.
6. Verify the chain using `instanceof` and `Object.getPrototypeOf()`.

## Level 6 — ES6 classes

1. Convert the Employee constructor into an ES6 class.
2. Create Developer and Manager classes using `extends`.
3. Use `super()` to initialise parent properties.
4. Override one parent method.
5. Use `super.method()` to reuse parent behaviour.
6. Create a static method.
7. Create a getter and setter.
8. Create a private field using `#`.
9. Rebuild the Employee Management System.

---

# 12. Quick Revision Sheet

| Term | Meaning |
|---|---|
| Prototype | An object from which another object can inherit properties and methods |
| `[[Prototype]]` | An object's internal link to its prototype |
| `prototype` | A property on constructor functions used as the prototype for instances created with `new` |
| `__proto__` | A legacy accessor that exposes an object's internal prototype link |
| `Array.prototype` | The prototype object containing shared array instance methods |
| `call()` | Invokes a function immediately with a specified `this` value and individual arguments |
| `apply()` | Invokes a function immediately with a specified `this` value and an array-like arguments list |
| `bind()` | Returns a new function with a bound `this` value |
| `this` | For regular functions, primarily determined by the call site; for arrow functions, lexically inherited |
| Prototype chain | The sequence of linked prototype objects searched during property lookup |
| Constructor function | A function used with `new` to initialise new objects |
| Instance | An object created by a constructor or class |
| `Object.create()` | Creates an object with a specified prototype |
| `instanceof` | Checks whether a constructor's prototype appears in an object's prototype chain |
| Class | Cleaner syntax for creating constructor/prototype-based object systems |
| `extends` | Declares class inheritance |
| `super()` | Calls the parent class constructor in a derived constructor |
| Static method | A method called on the class itself, not on its instances |
| Getter | A method accessed like a property when reading a value |
| Setter | A method accessed like a property when assigning a value |
| Private field | A class field declared with `#` and accessible only within the class's permitted scope |

## Five key ideas to remember

1. Objects can share methods through their prototypes.
2. Array methods such as `map()` and `filter()` are available through `Array.prototype`.
3. `call()`, `apply()` and `bind()` help control the `this` value of regular functions.
4. JavaScript searches the prototype chain when a property is not found directly on an object.
5. ES6 classes provide cleaner syntax while still using JavaScript's prototype-based inheritance system.

---

# 13. Recommended Documentation

Use these references to explore the concepts further:

- [MDN: Inheritance and the prototype chain](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain)
- [MDN: Array](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array)
- [MDN: Function.prototype.call()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/call)
- [MDN: Function.prototype.apply()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/apply)
- [MDN: Function.prototype.bind()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind)
- [MDN: `this`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this)
- [MDN: `__proto__`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/proto)
- [MDN: Classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes)

---

**End of notes — Practice every example by typing it yourself, predicting the output, and then running the code.**
