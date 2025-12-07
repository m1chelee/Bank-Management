#!/usr/bin/env node

/**
 * Bank Management System - Comprehensive Setup & Start Script
 * This script:
 * 1. Tests MySQL connection
 * 2. Initializes the database
 * 3. Starts the server
 */

const { spawn } = require('child_process');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

function log(color, message) {
  console.log(`${color}${message}${colors.reset}`);
}

async function testConnection() {
  log(colors.cyan, '\n🔍 Testing MySQL connection...');
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || '',
    });
    await connection.end();
    log(colors.green, '✓ MySQL connection successful!');
    return true;
  } catch (err) {
    log(colors.red, `✗ MySQL connection failed: ${err.message}`);
    log(colors.yellow, '⚠ Make sure MySQL is running and .env credentials are correct');
    return false;
  }
}

async function initDatabase() {
  log(colors.cyan, '\n📦 Initializing database...');
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || '',
    });

    // Read SQL file
    const sqlFile = path.join(__dirname, 'db_init.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');

    // Split by semicolon and execute each statement
    const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);

    for (const statement of statements) {
      try {
        await connection.query(statement);
      } catch (err) {
        // Ignore some errors (like table already exists)
        if (!err.message.includes('already exists')) {
          console.error('Error:', err.message);
        }
      }
    }

    await connection.end();
    log(colors.green, '✓ Database initialized successfully!');
    return true;
  } catch (err) {
    log(colors.red, `✗ Database initialization failed: ${err.message}`);
    return false;
  }
}

async function startServer() {
  log(colors.cyan, '\n🚀 Starting server...');
  log(colors.bright + colors.cyan, '\n================================');
  log(colors.bright + colors.cyan, '   Server Starting on Port 3000');
  log(colors.bright + colors.cyan, '================================\n');
  log(colors.green, '✓ API available at: http://localhost:3000/api');
  log(colors.green, '✓ Dashboard at: http://localhost:3000');
  log(colors.yellow, '⚠ Press Ctrl+C to stop the server\n');

  // Start the server as a child process
  const server = spawn('node', ['server.js'], { stdio: 'inherit' });

  server.on('error', (err) => {
    log(colors.red, `✗ Server error: ${err.message}`);
    process.exit(1);
  });

  server.on('exit', (code) => {
    if (code !== null) {
      log(colors.yellow, `\n⚠ Server exited with code ${code}`);
    }
  });
}

async function main() {
  try {
    log(colors.bright + colors.cyan, '\n╔════════════════════════════════════════╗');
    log(colors.bright + colors.cyan, '║  Bank Management System - Setup        ║');
    log(colors.bright + colors.cyan, '╚════════════════════════════════════════╝');

    // Step 1: Test connection
    const connected = await testConnection();
    if (!connected) {
      log(colors.yellow, '\n⚠ Continuing anyway... Server might still work.');
    }

    // Step 2: Initialize database
    await initDatabase();

    // Step 3: Start server
    await startServer();
  } catch (err) {
    log(colors.red, `✗ Fatal error: ${err.message}`);
    process.exit(1);
  }
}

main();
