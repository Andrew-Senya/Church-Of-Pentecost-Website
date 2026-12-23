import mongoose from 'mongoose';

let reconnectTimer;

function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = undefined;
    connectDatabase();
  }, 15000);
  reconnectTimer.unref?.();
}

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    console.warn('MongoDB not configured — API is running with safe fallback content.');
    return false;
  }
  if (mongoose.connection.readyState === 1) return true;
  if (mongoose.connection.readyState === 2) return false;
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = undefined;
    console.log('MongoDB connected');
    return true;
  } catch (error) {
    console.warn(`MongoDB unavailable — fallback mode enabled: ${error.message}`);
    scheduleReconnect();
    return false;
  }
}
