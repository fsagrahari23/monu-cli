#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const projectName = process.argv[2];

if (!projectName) {
  console.log("Please provide a project name.");
  console.log("Example: monu-cli2 my-app");
  process.exit(1);
}

const projectPath = path.join(process.cwd(), projectName);

if (fs.existsSync(projectPath)) {
  console.log(`A directory named "${projectName}" already exists.`);
  process.exit(1);
}

console.log(`Creating Express API app: ${projectName}...`);

fs.mkdirSync(projectPath, { recursive: true });

runCommand("npm init -y", projectPath);
updatePackageJson(projectPath, projectName);

console.log("Installing dependencies...");
runCommand(
  "npm install express dotenv cors morgan mongoose express-validator swagger-jsdoc swagger-ui-express",
  projectPath
);

console.log("Installing dev dependencies...");
runCommand("npm install nodemon --save-dev", projectPath);

[
  "config",
  "controllers",
  "middleware",
  "models",
  "routes",
].forEach((directory) => {
  fs.mkdirSync(path.join(projectPath, directory), { recursive: true });
});

const files = {
  ".gitignore": `
node_modules
.env
`,

  ".env": `
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/${projectName}
NODE_ENV=development
`,

  "server.js": `
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");
const connectDb = require("./config/db");
const swaggerSpec = require("./config/swagger");
const userRoutes = require("./routes/user.router");
const {
  AppError,
  globalErrorHandler,
} = require("./middleware/globalErrorHandler");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to your generated Express API.",
    docs: \`http://localhost:\${PORT}/api-docs\`,
  });
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/users", userRoutes);

app.use((req, res, next) => {
  next(new AppError(\`Route \${req.originalUrl} not found\`, 404));
});

app.use(globalErrorHandler);

const startServer = async () => {
  try {
    await connectDb();
    app.listen(PORT, () => {
      console.log(\`Server running on http://localhost:\${PORT}\`);
      console.log(\`OpenAPI docs available via Swagger UI at http://localhost:\${PORT}/api-docs\`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
`,

  "config/db.js": `
const mongoose = require("mongoose");

const connectDb = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    throw error;
  }
};

module.exports = connectDb;
`,

  "config/swagger.js": `
const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "User API",
      version: "1.0.0",
      description: "API scaffold generated with monu-cli2 using OpenAPI + Swagger UI",
    },
    servers: [
      {
        url: \`http://localhost:\${process.env.PORT || 5000}\`,
        description: "Local server",
      },
    ],
  },
  apis: [path.join(__dirname, "../routes/*.js")],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
`,

  "models/user.model.js": `
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    age: {
      type: Number,
      min: [0, "Age must be a positive number"],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
`,

  "controllers/user.controller.js": `
const User = require("../models/user.model");
const { AppError } = require("../middleware/globalErrorHandler");

const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const user = await User.create(req.body);

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
`,

  "routes/user.router.js": `
const express = require("express");
const { body, param, validationResult } = require("express-validator");
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require("../controllers/user.controller");

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: errors.array(),
    });
  }

  next();
};

const userIdValidation = [
  param("id").isMongoId().withMessage("A valid MongoDB user id is required"),
  validate,
];

const createUserValidation = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("A valid email is required"),
  body("age")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Age must be a positive whole number"),
  validate,
];

const updateUserValidation = [
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Name cannot be empty"),
  body("email")
    .optional()
    .isEmail()
    .withMessage("A valid email is required"),
  body("age")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Age must be a positive whole number"),
  validate,
];

/**
 * @openapi
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           example: 6656d9a9c6216d4db4e7c123
 *         name:
 *           type: string
 *           example: John Doe
 *         email:
 *           type: string
 *           format: email
 *           example: john@example.com
 *         age:
 *           type: integer
 *           example: 28
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     UserInput:
 *       type: object
 *       required:
 *         - name
 *         - email
 *       properties:
 *         name:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         age:
 *           type: integer
 */

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get all users
 *     tags:
 *       - Users
 *     responses:
 *       200:
 *         description: Users fetched successfully
 *   post:
 *     summary: Create a new user
 *     tags:
 *       - Users
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserInput'
 *     responses:
 *       201:
 *         description: User created successfully
 */
router.route("/").get(getAllUsers).post(createUserValidation, createUser);

/**
 * @openapi
 * /api/users/{id}:
 *   get:
 *     summary: Get a user by id
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User fetched successfully
 *   put:
 *     summary: Update a user by id
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserInput'
 *     responses:
 *       200:
 *         description: User updated successfully
 *   delete:
 *     summary: Delete a user by id
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User deleted successfully
 */
router
  .route("/:id")
  .get(userIdValidation, getUserById)
  .put(userIdValidation, updateUserValidation, updateUser)
  .delete(userIdValidation, deleteUser);

module.exports = router;
`,

  "middleware/globalErrorHandler.js": `
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = String(statusCode).startsWith("4") ? "fail" : "error";

    Error.captureStackTrace(this, this.constructor);
  }
}

const globalErrorHandler = (error, req, res, next) => {
  let formattedError = error;

  if (error.name === "CastError") {
    formattedError = new AppError("Invalid resource id", 400);
  }

  if (error.code === 11000) {
    const duplicateField = Object.keys(error.keyValue || {})[0] || "field";
    formattedError = new AppError(
      \`\${duplicateField} already exists. Please use a different value.\`,
      409
    );
  }

  if (error.name === "ValidationError") {
    const message = Object.values(error.errors)
      .map((item) => item.message)
      .join(", ");
    formattedError = new AppError(message, 400);
  }

  res.status(formattedError.statusCode || 500).json({
    success: false,
    status: formattedError.status || "error",
    message: formattedError.message || "Internal server error",
    ...(process.env.NODE_ENV !== "production" && { stack: formattedError.stack }),
  });
};

module.exports = {
  AppError,
  globalErrorHandler,
};
`,
};

Object.entries(files).forEach(([filePath, content]) => {
  fs.writeFileSync(path.join(projectPath, filePath), content.trimStart());
});

console.log("Express API project created successfully.");
console.log(`Next steps: cd ${projectName} && npm run dev`);

function runCommand(command, cwd) {
  execSync(command, {
    cwd,
    stdio: "inherit",
  });
}

function updatePackageJson(projectRoot, name) {
  const packageJsonPath = path.join(projectRoot, "package.json");
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));

  packageJson.name = name;
  packageJson.description =
    "Express API generated with monu-cli2 using OpenAPI + Swagger UI";
  packageJson.main = "server.js";
  packageJson.scripts = {
    start: "node server.js",
    dev: "nodemon server.js",
  };

  fs.writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);
}
