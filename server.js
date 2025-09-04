const express = require('express')
const mongoose = require('mongoose')
const path = require('path')
const app = express()
const port = 8080


app.use(express.static(__dirname))
app.use(express.urlencoded({extended :true}))
app.use(express.static('public'));

mongoose.connect('mongodb://127.0.0.1:27017/banking')
const db = mongoose.connection
db.once('open',()=>{
    console.log("mongodb is connected succesfully")
})

app.get('/',(req,res)=>{
    res.sendFile(path.join(__dirname,'home.html'))
})

app.get('/register',(req,res)=>{
    res.sendFile(path.join(__dirname,'register.html'))
})





const accountSchema = new mongoose.Schema({
    accno: Number,
    accname: String,
    balance: Number,
    accounttype: String
});

const userLoginSchema = new mongoose.Schema({
    accno: Number,
    username: String,
    password: String
});
const transactionSchema = new mongoose.Schema({
  accno: Number,
  type: String, // "credit" or "debit"
  amount: Number,
  description: String,
  date: { type: Date, default: Date.now }
});

const benificiaryschema = new mongoose.Schema({
       accno : Number,
       beniaccno : Number,
       beniname : String,
       relation : String
})
const accountdetailschema = new mongoose.Schema({
  accno: Number,
  fname: String,
  dob: Date,
  email: String,
  phone: Number,
  Address: String,
  gender: String
});
const accountdetail = mongoose.model('accountdetail', accountdetailschema);

const benificiary = mongoose.model('benificiary',benificiaryschema);

const Transaction = mongoose.model('Transaction', transactionSchema);


const Account = mongoose.model('Account', accountSchema);
const UserLogin = mongoose.model('UserLogin', userLoginSchema);

app.get('/regform', (req, res) => {
    res.sendFile(path.join(__dirname, 'newreg.html')); 
});

app.post('/add-details', async (req, res) => {
  const { accno, fname, dob, email, phone, Address, gender } = req.body;
  try {
    const detail = new accountdetail({ accno, fname, dob, email, phone, Address, gender });
    await detail.save();
    res.sendFile(path.join(__dirname,'benifit.html'));
  } catch (error) {
    console.error(error);
    res.status(500).send('Error saving details.');
  }
});



app.post('/add-beneficiary', async (req, res) => {
  try {
    const benidata = new benificiary({
      accno: req.body.accno,
      beniaccno: req.body.beniaccno,
      beniname: req.body.beniname,
      relation: req.body.relation
    });

    await benidata.save();
    res.sendFile(path.join(__dirname,'success.html'));
  } catch (error) {
    console.error(error);
    res.status(500).send("Error saving beneficiary data.");
  }
});

app.post('/createAccount', async (req, res) => {
  try {
    const { accno, accname, balance, acctype } = req.body;

    const exists = await Account.findOne({ accno });
    if (exists) {
      return res.send("Account number already exists.");
    }

    const account = new Account({
      accno,
      accname,
      balance,
      accounttype: acctype
    });

    await account.save();
    await Transaction.create({
      accno: parseInt(accno),
      type: "credit",
      amount: Number(balance),
      description: "Initial deposit"
    });

    res.sendFile(path.join(__dirname, 'userdetails.html'));
  } catch (err) {
    console.error(err);
    res.send("Error creating account.");
  }
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).send("Username and password are required.");
  }

  try {
    
    if (username === "Admin") {
      if (password === "Adminsbi") {
        return res.sendFile(path.join(__dirname, 'basic.html'));
      } else {
        return res.status(401).send("Incorrect password");
      }
    }

    // Regular user login
    const user = await UserLogin.findOne({ username, password });
    if (!user) return res.status(401).send("Invalid username or password");

    const account = await Account.findOne({ accno: user.accno });
    if (!account) return res.status(404).send("Account not found");

    // Redirect to user dashboard route
    res.redirect(`/dashboard/${user.accno}`);

  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});


app.get('/transferpage/:accno', (req, res) => {
  const accno = req.params.accno;
  res.send(`
   <!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Transfer Money</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #fcece4, #e2d4f7); /* soft peach-violet */
      height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .transfer-container {
      background: #ffffffee;
      padding: 40px;
      border-radius: 16px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
      text-align: center;
      width: 380px;
    }

    h1 {
      color: #5a4d63;
      font-size: 24px;
      margin-bottom: 30px;
    }

    label {
      display: block;
      margin: 15px 0 5px;
      color: #444;
      text-align: left;
    }

    input {
      width: 100%;
      padding: 10px;
      border: 1px solid #ccc;
      border-radius: 8px;
      font-size: 16px;
    }

    button {
      margin-top: 25px;
      padding: 12px 0;
      width: 100%;
      background-color: #9b71aa; /* soft violet */
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      cursor: pointer;
      transition: background 0.3s;
    }

    button:hover {
      background-color: #7f5a8e;
    }

    .back-link {
      display: inline-block;
      margin-top: 20px;
      text-decoration: none;
      color: #6b5f75;
      font-weight: 500;
      transition: color 0.3s;
    }

    .back-link:hover {
      color: #4b3f58;
    }
  </style>
</head>
<body>

  <div class="transfer-container">
    <h1>Transfer Money </h1>
    <form action="/transfer" method="POST">
      <input type="hidden" name="fromAcc" value="${accno}" />
      
      <label>To Account Number:</label>
      <input type="number" name="toAcc" required />
      
      <label>Amount:</label>
      <input type="number" name="amount" required />
      
      <button type="submit">Transfer</button>
    </form>
    
    <a class="back-link" href="/dashboard/${accno}">← Back to Dashboard</a>
  </div>

</body>
</html>

  `);
});

app.get('/dashboard/:accno', async (req, res) => {
  const accno = parseInt(req.params.accno);

  try {
    const user = await UserLogin.findOne({ accno });
    const account = await Account.findOne({ accno });

    if (!user || !account) {
      return res.status(404).send("User or account not found.");
    }

    res.send(`  <!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>User Dashboard</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      height: 100vh;
      background: linear-gradient(135deg, #f8e8e4, #dcd6f7); /* Peach-Violet tone */
      font-family: 'Segoe UI', sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      position: relative;
    }

    .dashboard {
      background: #ffffffee;
      padding: 40px 30px;
      border-radius: 18px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
      text-align: center;
      width: 360px;
      animation: fadeIn 1s ease-in-out;
    }

    h1 {
      font-size: 26px;
      margin-bottom: 10px;
      color: #4a4a4a;
    }

    p {
      font-size: 16px;
      color: #5c5c5c;
      margin: 6px 0;
    }

    .btn {
      display: block;
      width: 100%;
      margin: 14px 0;
      padding: 12px 0;
      font-size: 16px;
      color: white;
      background-color: #a26ea1; /* soft violet */
      border: none;
      border-radius: 10px;
      text-decoration: none;
      transition: background 0.3s ease;
      opacity: 0;
      transform: translateY(20px);
      animation: fadeInUp 0.5s forwards;
    }

    .btn:nth-of-type(1) {
      animation-delay: 0.8s;
    }

    .btn:nth-of-type(2) {
      animation-delay: 1.4s;
    }

    .btn:hover {
      background-color: #825b82;
    }

    .logout {
      position: absolute;
      top: 20px;
      left: 30px;
      text-decoration: none;
      background: #999;
      color: white;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 14px;
      transition: background 0.3s;
      animation: fadeIn 0.8s ease forwards;
      animation-delay: 0.3s;
    }

    .logout:hover {
      background-color: #777;
    }

    @keyframes fadeInUp {
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
  </style>
</head>
<body>

  <a href="/" class="logout">Log Out</a>

  <div class="dashboard">
    <h1>Welcome, ${user.username}</h1>
    <p><strong>Account Number:</strong> ${account.accno}</p>
    <p><strong>Balance:</strong> ₹${account.balance}</p>

   <a class="btn" href="/transactions/${account.accno}">Show Transaction History</a>
<a class="btn" href="/transferpage/${account.accno}">Transfer Money</a>
<a class="btn" href="/view-beneficiaries/${account.accno}">View Beneficiaries</a>
<a class="btn" href="/view-details/${account.accno}">View Personal Details</a>

  </div>

</body>
</html>


    `);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

app.get('/view-beneficiaries/:accno', async (req, res) => {
  const accno = parseInt(req.params.accno);
  try {
    const list = await benificiary.find({ accno });
    if (list.length === 0) {
      return res.send(`<h2 style="font-family:sans-serif;text-align:center;">No beneficiaries found.</h2><p style="text-align:center;"><a href="/dashboard/${accno}">Go Back</a></p>`);
    }

    let html = `
    <html><head><title>Beneficiaries</title>
    <style>
      body {
        background: linear-gradient(135deg, #e0c3fc, #8ec5fc);
        font-family: 'Segoe UI', sans-serif;
        padding: 40px;
        color: #333;
      }
      h2 {
        text-align: center;
        color: #5f3dc4;
      }
      table {
        width: 80%;
        margin: auto;
        border-collapse: collapse;
        background: #fff;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 8px 20px rgba(99, 106, 255, 0.2);
      }
      th, td {
        padding: 14px;
        border-bottom: 1px solid #ddd;
        text-align: center;
      }
      th {
        background-color: #a0b4ff;
        color: #fff;
      }
      a {
        display: block;
        text-align: center;
        margin-top: 20px;
        text-decoration: none;
        color: #4a3da4;
        font-weight: bold;
      }
    </style></head><body>
    <h2>Beneficiaries</h2>
    <table>
      <tr><th>Beneficiary Account No</th><th>Name</th><th>Relation</th></tr>`;
    
    list.forEach(b => {
      html += `<tr><td>${b.beniaccno}</td><td>${b.beniname}</td><td>${b.relation}</td></tr>`;
    });

    html += `</table><a href="/dashboard/${accno}">⟵ Back to Dashboard</a></body></html>`;
    res.send(html);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error retrieving beneficiaries.");
  }
});

app.get('/view-details/:accno', async (req, res) => {
  const accno = parseInt(req.params.accno);
  try {
    const detail = await accountdetail.findOne({ accno });

    if (!detail) {
      return res.send(`<h2 style="font-family:sans-serif;text-align:center;">No personal details found.</h2><p style="text-align:center;"><a href="/dashboard/${accno}">Go Back</a></p>`);
    }

    res.send(`
    <html><head><title>Personal Details</title>
    <style>
      body {
        background: linear-gradient(135deg, #fceabb, #f8b500);
        font-family: 'Segoe UI', sans-serif;
        padding: 40px;
        color: #333;
      }
      .container {
        width: 400px;
        margin: auto;
        background: #fff8e1;
        padding: 30px;
        border-radius: 16px;
        box-shadow: 0 10px 25px rgba(248, 181, 0, 0.3);
      }
      h2 {
        text-align: center;
        color: #c98200;
      }
      p {
        font-size: 16px;
        margin: 12px 0;
      }
      a {
        display: block;
        text-align: center;
        margin-top: 20px;
        text-decoration: none;
        color: #a56f00;
        font-weight: bold;
      }
    </style></head><body>
    <div class="container">
      <h2>Personal Details</h2>
      <p><strong>Account No:</strong> ${detail.accno}</p>
      <p><strong>Full Name:</strong> ${detail.fname}</p>
      <p><strong>DOB:</strong> ${new Date(detail.dob).toLocaleDateString()}</p>
      <p><strong>Email:</strong> ${detail.email}</p>
      <p><strong>Phone:</strong> ${detail.phone}</p>
      <p><strong>Address:</strong> ${detail.Address}</p>
      <p><strong>Gender:</strong> ${detail.gender}</p>
      <a href="/dashboard/${accno}">⟵ Back to Dashboard</a>
    </div>
    </body></html>
    `);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error retrieving personal details.");
  }
});


app.post('/transfer', async (req, res) => {
  try {
    const { fromAcc, toAcc, amount } = req.body;
    const fromAccountNo = parseInt(fromAcc);
    const toAccountNo = parseInt(toAcc);
    const transferAmount = Number(amount);

    if (!fromAccountNo || !toAccountNo || !transferAmount || transferAmount <= 0) {
      return res.status(400).send('Invalid input');
    }

    if (fromAccountNo === toAccountNo) {
      return res.status(400).send('Cannot transfer to the same account');
    }

    const fromAccount = await Account.findOne({ accno: fromAccountNo });
    const toAccount = await Account.findOne({ accno: toAccountNo });

    if (!fromAccount || !toAccount) return res.status(404).send('Account not found');

    if (fromAccount.balance < transferAmount) {
      return res.status(400).send('Insufficient balance');
    }

    fromAccount.balance -= transferAmount;
    toAccount.balance += transferAmount;

    await fromAccount.save();
    await toAccount.save();

    await Transaction.create([
      {
        accno: fromAccountNo,
        type: "debit",
        amount: transferAmount,
        description: `Money transferred to account ${toAccountNo}`
      },
      {
        accno: toAccountNo,
        type: "credit",
        amount: transferAmount,
        description: `Money received from account ${fromAccountNo}`
      }
    ]);

    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Transfer Successful</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', sans-serif;
      background: #e6f4ea; /* light green background */
      height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .message-container {
      background: #ffffffdd;
      padding: 40px 50px;
      border-radius: 16px;
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
      text-align: center;
      width: 350px;
    }

    h3 {
      color: #2d7a34; /* dark green */
      font-size: 26px;
      margin-bottom: 25px;
      font-weight: 600;
    }

    a {
      text-decoration: none;
      display: inline-block;
      padding: 12px 30px;
      background-color: #4caf50; /* green */
      color: white;
      border-radius: 12px;
      font-weight: 600;
      transition: background-color 0.3s;
    }

    a:hover {
      background-color: #3a8a32;
    }
  </style>
</head>
<body>

  <div class="message-container">
    <h3>Transfer successful!</h3>
    <a href="/dashboard/${fromAccountNo}">Back to Dashboard</a>
  </div>

</body>
</html>
`);
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
});


app.get('/transactions/:accno', async (req, res) => {
  const accno = parseInt(req.params.accno);

  try {
    const transactions = await Transaction.find({ accno }).sort({ date: -1 });

    if (!transactions.length) {
      return res.send(`
        <h3 style="text-align:center;">No transactions found for account ${accno}</h3>
        <a href="/loginpage" style="
          display:inline-block; 
          margin:20px auto; 
          padding:10px 20px; 
          background:#a26ea1; 
          color:#fff; 
          text-decoration:none; 
          border-radius:6px;
          font-weight:600;
          transition: background-color 0.3s ease;
          text-align:center;
        "
        onmouseover="this.style.background='#825b82'" 
        onmouseout="this.style.background='#a26ea1'">Back to Login</a>
      `);
    }

    let html = `
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: #f9fafb;
          margin: 30px;
          color: #333;
          position: relative;
          padding-top: 70px;
        }
        h1 {
          text-align: center;
          color: #5c3a63;
          margin-bottom: 30px;
          font-weight: 700;
        }
        table {
          width: 100%;
          max-width: 900px;
          margin: 0 auto 20px auto;
          border-collapse: separate;
          border-spacing: 0 12px;
          box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
          background: white;
          border-radius: 10px;
          overflow: hidden;
        }
        th, td {
          padding: 12px 20px;
          text-align: left;
        }
        th {
          background-color: #a26ea1;
          color: white;
          font-weight: 600;
          font-size: 16px;
          letter-spacing: 0.05em;
        }
        tbody tr {
          border-radius: 8px;
          transition: background-color 0.3s ease;
        }
        tbody tr:hover {
          background-color: #825b82;
          color: white;
        }
        tbody td {
          border-bottom: 1px solid #ddd;
          font-size: 15px;
        }
        tbody tr:last-child td {
          border-bottom: none;
        }
        /* Back button fixed top-left */
        a.back-link {
          position: fixed;
          top: 20px;
          left: 20px;
          padding: 10px 22px;
          background-color: #a26ea1;
          color: white;
          text-decoration: none;
          font-weight: 600;
          border-radius: 8px;
          box-shadow: 0 4px 8px rgba(162, 110, 161, 0.4);
          transition: background-color 0.3s ease, box-shadow 0.3s ease;
          z-index: 1000;
          font-size: 16px;
          user-select: none;
        }
        a.back-link:hover {
          background-color: #825b82;
          box-shadow: 0 6px 12px rgba(130, 91, 130, 0.6);
        }
      </style>

      <a href="/dashboard/${accno}" class="back-link">← Back</a>
      <h1>Transaction History</h1>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Amount</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
    `;

    transactions.forEach(txn => {
      html += `
        <tr>
          <td>${txn.date.toLocaleString()}</td>
          <td>${txn.type}</td>
          <td>₹${txn.amount}</td>
          <td>${txn.description}</td>
        </tr>
      `;
    });

    html += `
        </tbody>
      </table>
    `;

    res.send(html);

  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});


// Handle user login creation (from second form, action="/reg")
app.post('/reg', async (req, res) => {
    try {
        const { accno, username, password } = req.body;

        // Check if username already exists
        const userExists = await UserLogin.findOne({ username });
        if (userExists) {
            return res.send("Username already taken.");
        }

        // Check if account exists for that accno
        const account = await Account.findOne({ accno });
        if (!account) {
            return res.send("Account number does not exist. Create account first.");
        }

        const user = new UserLogin({ accno, username, password });
        await user.save();

        res.sendFile(path.join(__dirname,'loginsu.html'));
    } catch (err) {
        console.error(err);
        res.send("Error creating user login.");
    }
});

app.get('/accview', (req, res) => {
    res.sendFile(path.join(__dirname, 'view.html'));
});

app.get('/accounts', async (req, res) => {
    try {
        const accounts = await Account.find({});
        res.json(accounts);
    } catch (err) {
        console.error('Error fetching accounts:', err);
        res.status(500).json({ error: 'Failed to fetch accounts' });
    }
});

app.get('/account/:accno', async (req, res) => {
  try {
    const accno = parseInt(req.params.accno); // Ensure accno is a number
    const account = await Account.findOne({ accno });

    if (!account) return res.status(404).send("Account not found");

    res.json(account);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

// Search by Account Type
app.get('/account/type/:acctype', async (req, res) => {
  try {
    const acctype = req.params.acctype;
    const accounts = await Account.find({ accounttype: acctype });

    if (!accounts.length) return res.status(404).send("No accounts found");

    res.json(accounts);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

app.post('/transfer', async (req, res) => {
  try {
    const { fromAcc, toAcc, amount } = req.body;
    const fromAccountNo = parseInt(fromAcc);
    const toAccountNo = parseInt(toAcc);
    const transferAmount = Number(amount);

    if (!fromAccountNo || !toAccountNo || !transferAmount || transferAmount <= 0) {
      return res.status(400).send('Invalid input');
    }

    if (fromAccountNo === toAccountNo) {
      return res.status(400).send('Cannot transfer to the same account');
    }

    const fromAccount = await Account.findOne({ accno: fromAccountNo });
    const toAccount = await Account.findOne({ accno: toAccountNo });

    if (!fromAccount || !toAccount) return res.status(404).send('Account not found');

    if (fromAccount.balance < transferAmount) {
      return res.status(400).send('Insufficient balance');
    }

    fromAccount.balance -= transferAmount;
    toAccount.balance += transferAmount;

    await fromAccount.save();
    await toAccount.save();

    // Log transactions
    await Transaction.create([
      {
        accno: fromAccountNo,
        type: "debit",
        amount: transferAmount,
        description: `Transfer to ${toAccountNo}`
      },
      {
        accno: toAccountNo,
        type: "credit",
        amount: transferAmount,
        description: `Received from ${fromAccountNo}`
      }
    ]);

    res.sendFile(path.join(__dirname, '/update/transuccess.html'));
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
});


app.post('/withdraw', async (req, res) => {
  try {
    const accno = parseInt(req.body.accno);
    const amount = Number(req.body.inidep);

    if (!accno || !amount || amount <= 0) {
      return res.status(400).send('Invalid account number or amount');
    }

    const account = await Account.findOne({ accno });

    if (!account || account.balance < amount) {
      return res.status(400).send('Insufficient balance or account not found');
    }

    account.balance -= amount;
    await account.save();

    await Transaction.create({
      accno,
      type: "debit",
      amount,
      description: "Cash withdrawal"
    });

    res.sendFile(path.join(__dirname, '/update/withsuccess.html'));
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
});


app.post('/deposit', async (req, res) => {
  try {
    const accno = parseInt(req.body.accno);
    const amount = Number(req.body.inidep);

    if (!accno || !amount || amount <= 0) {
      return res.status(400).send('Invalid account number or amount');
    }

    const account = await Account.findOne({ accno });

    if (!account) {
      return res.status(404).send('Account not found');
    }

    account.balance += amount;
    await account.save();

    await Transaction.create({
      accno,
      type: "credit",
      amount,
      description: "Cash deposit"
    });

    res.sendFile(path.join(__dirname, '/update/depsuccess.html'));
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
});


app.post('/delete', async (req, res) => {
  try {
    const accno = parseInt(req.body.accno);

    if (!accno) {
      return res.status(400).send('Invalid account number');
    }

    // Delete account from Account collection
    const deletedAccount = await Account.findOneAndDelete({ accno });
      const dele = await accountdetail.findOneAndDelete({ accno });
     const deleAccount = await benificiary.findMany({ accno });

    // Also delete corresponding user login if exists
    await UserLogin.findOneAndDelete({ accno });

    if (!deletedAccount) {
      return res.status(404).send('Account not found');
    }

    res.sendFile(path.join(__dirname, 'dsucs.html')); // create a success page or send a success message
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
});

app.get('/account/:accno', async (req, res) => {
  const accno = parseInt(req.params.accno);
  const account = await Account.findOne({ accno });
  if (!account) return res.status(404).send("Account not found");
  res.json(account);
});

app.get('/transactions/:accno', async (req, res) => {
  const accno = parseInt(req.params.accno);
  const txns = await Transaction.find({ accno }).sort({ date: -1 });
  res.json(txns);
});

app.listen(port,()=>{
    console.log(`server is running ${port}`)
})