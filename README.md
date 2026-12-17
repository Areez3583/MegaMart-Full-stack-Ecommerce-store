# MegaMart – Online Shopping System

**Course:** CSC220 – Database Management Systems  
**Class:** BS-IT (5A)  
**Project:** MEGA MART

## 1. Introduction

MegaMart is an online shopping system developed to manage customers, products, categories, orders and payments. Customers can browse products, add items to their cart and place orders. The admin can manage database records and view reports.

## 2. Technologies Used

- Frontend: React, HTML and CSS
- Backend: Node.js and Express.js
- Database: Microsoft SQL Server
- Database Management: SSMS
- Development Tool: Visual Studio Code

## 3. Main Features

- Customer registration
- Product catalogue and search
- Shopping cart and checkout
- Automatic stock update during checkout
- Admin panel
- Insert, update, delete and search records
- Sales and database reports
- Input validation and error handling

## 4. Database Tables

1. Users
2. Customers
3. Admins
4. CustomerPhones
5. Categories
6. Products
7. Orders
8. OrderDetails
9. Payments

## 5. Project Setup

### Database

Open MegaMartDB.sql in SSMS and execute the script to create the database and insert sample records. Update backend/config.json according to the local SQL Server instance. The backend uses Windows Authentication and ODBC Driver 18 for SQL Server.

### Backend

Open the backend folder in the terminal and run:

`npm install`

`node server.js`

Backend URL: http://localhost:3000

### Frontend

Open the frontend folder in another terminal and run:

`npm install`

`npm run dev`

Website URL: http://localhost:5173

## 6. Assignment Requirements Mapping

| Requirement | Implementation |
|---|---|
| Database connection | backend/config.json and db.js |
| CRUD operations | Admin.jsx and server.js |
| Search records | Admin.jsx and App.jsx |
| Many-to-many relationship | Orders, Products and OrderDetails |
| Input validation | server.js and frontend forms |
| Equi join | Reports – Equi Join |
| Theta join | Reports – Theta Join |
| Natural join equivalent | Reports – Natural Join |
| Left outer join | Reports – Left Join |
| Right outer join | Reports – Right Join |
| Full outer join | Reports – Full Join |
| Self join | Reports – Self Join |
| GROUP BY and HAVING | Reports – Grouping |
| Subquery | Reports – NOT EXISTS |
| Best-sellers report | Reports – Best Sellers |
| Integrity constraints | MegaMartDB.sql |
| ER and EER diagrams | Project report |
| Relational schema | Project report |
| Normalization up to BCNF | Project report |
| Relational algebra | Project report |
| Sample data | MegaMartDB.sql |

## 7. Project Scope

This project is developed for academic purposes and runs locally. Payment processing is simulated, and the admin panel does not include authentication.

## 8. Conclusion

MegaMart demonstrates how a relational database can be connected to a working web application. It implements database concepts such as relationships, normalization, integrity constraints, joins and CRUD operations in an online shopping system.