const mongoose = require('mongoose');

const tarefaSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: [true, 'Título é obrigatório'],
        trim: true
    },
    descricao: {
        type: String,
        default: ''
    },
    prioridade: {
        type: String,
        enum: ['baixa', 'media', 'alta'],
        default: 'media'
    },
    concluida: {
        type: Boolean,
        default: false
    },
    dataCriacao: {
        type: Date,
        default: Date.now
    },
    dataAtualizacao: {
        type: Date,
        default: Date.now
    }
});

tarefaSchema.pre('save', function(next) {
    this.dataAtualizacao = new Date();
    next();
});

module.exports = mongoose.model('tarefas', tarefaSchema);