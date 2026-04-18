# AidLink

AidLink is a platform designed to connect donors with verified NGOs. It focuses on transparent giving and allows organizations to track their fundraising efforts and share real-world impact stories. This project is structured as a monorepo containing both the frontend and backend applications.

## Project Structure

All core code resides in the `apps/` directory:
- `apps/web`: The frontend, built with Next.js.
- `apps/api`: The backend server, built with Node.js and Express.

## Main Features

- **Donor Experience**: Donors can browse verified fundraising campaigns, make secure contributions using the Khalti payment gateway, and read impact stories from completed campaigns.
- **NGO Dashboard**: Registered NGOs can manage their profiles, launch robust fundraising campaigns, and post updates on how the funds were utilized.
- **Trust and Verification**: An admin approval system ensures that every NGO on the platform has been reviewed and verified before they can accept donations.

## Technology Stack

**Frontend**
- Next.js (React)
- Tailwind CSS for responsive styling
- Framer Motion for interface animations
- Chart.js for data visualization

**Backend**
- Node.js with Express
- MongoDB (via Mongoose)
- JWT-based authentication
- Multer for file uploads
- Google Apps Script (handles platform emails)

## Local Development

To run the platform locally, you will need Node.js and MongoDB installed on your machine.

**1. Start the API**
Change into the backend directory and install the necessary dependencies:
```bash
cd apps/api
npm install
```
Set up the required environment variables (e.g., MongoDB URI, secret keys) in a `.env` file, then boot the server:
```bash
npm run dev
```

**2. Start the Frontend**
Change into the web directory and install its dependencies:
```bash
cd apps/web
npm install
```
Start the Next.js development server:
```bash
npm run dev
```

Both parts of the application should now be running and responding to local changes.
