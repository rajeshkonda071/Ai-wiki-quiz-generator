import pino from 'pino';

const isDevelopment = process.env.NODE_ENV === 'development';

const logger = pino(
  isDevelopment
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            level: process.env.LOG_LEVEL || 'info',
            singleLine: false,
          },
        },
      }
    : {
        level: process.env.LOG_LEVEL || 'info',
      }
);

export default logger;
