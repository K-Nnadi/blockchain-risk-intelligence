import * as Joi from 'joi';

export const configValidationSchema = Joi.object({
  PORT: Joi.number().default(3001),
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().default('7d'),
  CORS_ORIGIN: Joi.string().default('http://localhost:3000'),
  DATABASE_HOST: Joi.string().required(),
  DATABASE_PORT: Joi.number().default(5432),
  DATABASE_USER: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  NEO4J_URI: Joi.string().required(),
  NEO4J_USER: Joi.string().required(),
  NEO4J_PASSWORD: Joi.string().required(),
  ETHERSCAN_API_KEY: Joi.string().required(),
  ETH_NETWORK: Joi.string().valid('sepolia', 'mainnet').default('sepolia'),
});
