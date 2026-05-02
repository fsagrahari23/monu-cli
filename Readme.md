# monu-cli2

`monu-cli2` is a simple CLI that scaffolds an Express.js REST API with MongoDB, Swagger docs, request validation, and centralized error handling.

## Installation

Install the CLI globally with npm:

```sh
npm install -g monu-cli2
```

If you are working from this repository locally, you can link it instead:

```sh
npm link
```

## Create a Project

Run the CLI with the project name you want:

```sh
monu-cli2 my-app
```

This will:

- Create a new folder named `my-app`
- Initialize `package.json`
- Install project dependencies
- Install `nodemon` as a dev dependency
- Generate a ready-to-run Express API boilerplate
- Add OpenAPI comment annotations that are rendered in Swagger UI

## Run the Generated Project

Move into the new project folder:

```sh
cd my-app
```

Start the development server:

```sh
npm run dev
```

The generated app uses this default environment file:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/my-app
NODE_ENV=development
```

Make sure MongoDB is running locally before starting the server.

After the app starts, Swagger docs will be available at:

```sh
http://localhost:5000/api-docs
```

The docs are generated from OpenAPI annotations written in the route files, then displayed with Swagger UI.

## Features

- Express.js API scaffold
- MongoDB connection with Mongoose
- OpenAPI annotations with Swagger UI documentation
- Request validation with `express-validator`
- Global error handling
- Sample user CRUD routes
- Pre-configured middleware with `cors`, `morgan`, and JSON parsing

## Generated Structure

```text
my-app/
|-- config/
|   |-- db.js
|   `-- swagger.js
|-- controllers/
|   `-- user.controller.js
|-- middleware/
|   `-- globalErrorHandler.js
|-- models/
|   `-- user.model.js
|-- routes/
|   `-- user.router.js
|-- .env
|-- .gitignore
|-- package.json
`-- server.js
```

## License

This project is licensed under the ISC License.
