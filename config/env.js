import {config} from 'dotenv';

config({path: `.env.${process.env.NODE_ENV || 'development'}.local`}); // extract all environment variables
//proccess..env holds all the environment variables. config sets them

export const {
    PORT, 
    NODE_ENV, 
    DB_URI,
    JWT_SECRET, JWT_EXPIRES_IN
} = process.env;