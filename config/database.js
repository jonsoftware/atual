const mongoose = require('mongoose');
require('dotenv').config();

// ✅ URL CORRIGIDA - COLE SUA URL AQUI
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://jonasananias21_db_user:lfQP4EiuH64KynbV@cluster0.obg4xh5.mongodb.net/tarefas_db?appName=Cluster0';

const connectionOptions = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    bufferCommands: false
};

const connectToDatabase = async () => {
    try {
        console.log('🔄 Tentando conectar ao MongoDB...');
        
        // Mostra URL mascarada (sem senha)
        const maskedURL = MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@');
        console.log(`📊 URL: ${maskedURL}`);
        
        await mongoose.connect(MONGODB_URI, connectionOptions);
        
        console.log('✅ Conectado ao MongoDB com sucesso!');
        console.log(`🗄️  Banco: ${mongoose.connection.name}`);
        console.log(`🌐 Host: ${mongoose.connection.host}`);
        console.log(`🔌 Porta: ${mongoose.connection.port}`);
        
        return true;
        
    } catch (error) {
        console.error('❌ ERRO ao conectar com MongoDB:', error.message);
        console.log('💡 O aplicativo continuará em modo offline');
        return false;
    }
};

// Event listeners
mongoose.connection.on('connected', () => {
    console.log('🔗 Mongoose CONECTADO ao MongoDB');
});

mongoose.connection.on('error', (error) => {
    console.error('💥 Erro na conexão Mongoose:', error.message);
});

mongoose.connection.on('disconnected', () => {
    console.log('🔌 Mongoose DESCONECTADO do MongoDB');
});

const getConnectionStatus = () => {
    const states = ['Desconectado', 'Conectado', 'Conectando', 'Desconectando'];
    
    return {
        status: states[mongoose.connection.readyState],
        readyState: mongoose.connection.readyState,
        host: mongoose.connection.host,
        port: mongoose.connection.port,
        name: mongoose.connection.name,
        isConnected: mongoose.connection.readyState === 1
    };
};

const testConnection = async () => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return false;
        }
        await mongoose.connection.db.admin().ping();
        return true;
    } catch (error) {
        return false;
    }
};

module.exports = {
    connectToDatabase,
    getConnectionStatus,
    testConnection,
    mongoose
};