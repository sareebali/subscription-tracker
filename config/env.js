import {config} from 'dotenv';

config({path: `.env.${process.env.NODE_ENV || 'development'}.local`}); // extract all environment variables
//proccess..env holds all the environment variables. config sets them

export const {
    PORT, 
    NODE_ENV, 
    DB_URI,
    SERVER_URL,
    JWT_SECRET, JWT_EXPIRES_IN,
    ARCJET_KEY, ARCJET_ENV,
    QSTASH_TOKEN, QSTASH_URL,
    EMAIL_PASSWORD
} = process.env;