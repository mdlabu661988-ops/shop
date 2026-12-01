// app.js
// This is the entry point for running the application under cPanel Phusion Passenger/Node.js app manager.
// Passenger will use this file to start the production server.

process.env.NODE_ENV = 'production';

import 'tsx/cjs';
import './server.ts';
