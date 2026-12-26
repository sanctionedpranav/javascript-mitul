// // call

// var employee1 = {
//   name: "Pranav",
//   dept: "IT",
// };

// var employee2 = {
//   name: "Mitul",
//   dept: "IT",
// };

// var employee3 = {
//   name: "Supreet",
//   dept: "IT",
// };

// function employee(){
//     console.log("Name: ", this.name);
//     console.log("Dept: ", this.dept);
// }

// employee.call(employee1);
// employee.call(employee2);
// employee.call(employee3);


// Apply

function introduce(city, role) {
    console.log(`${this.name} works as ${role} in ${city}`);
}

const employee = {
    name: "Pranav"
};

introduce.apply(employee, ["Delhi", "Developer"]);