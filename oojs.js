// var camry = {
//   brand: "Toyota",
//   model: "Camry",
//   color: "green",
//   speed: 0,

//   start() {
//     console.log("Car started");
//   },

//   accelerate() {
//     this.speed += 20;
//     console.log("Current speed is: ", this.speed);
//   },

//   break() {
//     this.speed -= 20;
//     console.log("Break speed is: ", this.speed);
//   },
// };

// car.start();

// car.accelerate();
// car.accelerate();

// car.break();
// car.break();

// Way to create obj literal
// var objName = {
//     property1: value1,
//     property2: value2,

//     methodName(){

//     }

// }

// var employee = {
//     id: 101,
//     name: "Pranav",
//     department: "IT",
//     salary: "10000000",

//     showDetails(){
//         console.log("Employee Name: ", this.name);
//         console.log("Employee Department: ", this.department);
//         console.log("Employee Salary: ", this.salary);
//     },

//     salaryCalc(){
//         console.log(this.salary * 12);
//     }
// }

// employee.showDetails();
// employee.salaryCalc();

// function createEmployee(name, salary) {
//   return {
//     name: name,
//     salary: salary,

//     showDetails() {
//       console.log(this.name, this.salary);
//     },
//   };
// }

// var pranav = createEmployee("Pranav", 100000);
// var mitul = createEmployee("Mitul", 200000);
// var supreet = createEmployee("Supreet", 300000);

// pranav.showDetails();
// mitul.showDetails();
// supreet.showDetails();

// function Employee(name, salary, department) {
//   this.name = name;
//   this.salary = salary;
//   this.department = department;
// }

// Employee.prototype.showDetails = function () {
//   console.log("Name: ", this.name);
//   console.log("Salary: ", this.salary);
//   console.log("Department", this.department);
// };

// Employee.prototype.calculateSalary = function () {
//   return this.salary * 12;
// };

// var pranav = new Employee("Pranav", 10000, "IT");
// var mitul = new Employee("Mitul", 10000, "IT");
// var supreet = new Employee("Supreet", 10000, "IT");
// var abc = {};

// console.log(pranav instanceof Employee);
// console.log(mitul instanceof Employee);
// console.log(supreet instanceof Employee);
// console.log(abc instanceof Employee);

// function introduce(role, city){
//   console.log(`${this.name} works as ${role} in ${city}`);
// }

// var user = {
//   name: "Pranav"
// }

// var completeIntro = introduce.bind(user, "Delhi");

// completeIntro("SDE");





function Person(name) {
  this.name = name;
}

Person.prototype.introduce = function () {
  console.log(`My name is ${this.name}`);
};


function Employee(name, salary) {
    Person.call(this, name);
    this.salary = salary;
}

Employee.prototype = Object.create(Person.prototype);
Employee.prototype.constructor = Employee;

Employee.prototype.work = function () {
    console.log(`${this.name} is working`);
};

function Developer(name, salary, language) {
    Employee.call(this, name, salary);
    this.language = language;
}

Developer.prototype = Object.create(Employee.prototype);
Developer.prototype.constructor = Developer;

Developer.prototype.code = function () {
    console.log(`${this.name} is coding in ${this.language}`);
};



const pranav = new Developer(
    "Pranav",
    80000,
    "JavaScript"
);

pranav.introduce();
pranav.work();
pranav.code();

console.log(pranav.__proto__.__proto__ === Employee.prototype);