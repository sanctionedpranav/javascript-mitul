// function getEmployees() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       console.log("Employees API Created");
//       resolve(["Mitul, Pranav, Supreet"]);
//     }, 1000);
//   });
// }

// function getSales() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       reject("Did not get the data")
//     }, 3000);
//   });
// }

// function getProducts() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       console.log("Products API Created");
//       resolve(["Laptop", "PC", "Monitor"]);
//     }, 1000);
//   });
// }

// Promise.all([
//     getEmployees(),
//     getSales(),
//     getProducts()
// ])

// .then((result)=>{
//     console.log("All API completed");
//     console.log(result);
// })
// .catch((err)=>{
//     console.log("One API failed!", err);

// })

//================================ Promise Race ==========================

// function getUserData() {
//   return new Promise((resolve) => {
//     setTimeout(() => {
//       resolve("User Data Received!");
//     }, 2000);
//   });
// }

// function timeOut() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       reject("Request Time Out!");
//     }, 5000);
//   });
// }

// Promise.race([getUserData(), timeOut()])
//   .then((result) => {
//     console.log(result);
//   })
//   .catch((err) => {
//     console.log(err);
//   });

//================================ Promise Any ================================

// function serverA() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       resolve("Server A is working");
//     }, 1000);
//   });
// }
// function serverB() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       reject("Server B is down");
//     }, 2000);
//   });
// }
// function serverC() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       resolve("Server C is working");
//     }, 3000);
//   });
// }

// Promise.any([serverA(), serverB(), serverC()])
//   .then((result) => {
//     console.log(result);
//   })
//   .catch((err) => {
//     console.log("The error is:", err);
//   });

//================================ Promise All Settled ================================

function employee(name, verified) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (verified) {
        resolve("Email Verified");
      } else {
        reject("Email Can not be verified!");
      }
    }, 2000);
  });
}

Promise.allSettled([
  employee("Pranav", false),
  employee("Mitul", true),
  employee("Supreet", true),
])
  .then((result) => {
    console.log(result);
  })
  .catch((err) => {
    console.log(err);
  });




