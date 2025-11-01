/**
 * AULA 1 - ROTAS DE API
 * 
 * Este arquivo contém todas as rotas relacionadas à API REST
 * da nossa aplicação. Aqui você pode adicionar novos endpoints.
 */

const express = require('express');
const router = express.Router();
const Tarefa = require('../models/tarefas'); // ✅ Importa o modelo MongoDB

// Fallback em memória quando o MongoDB estiver indisponível
let tarefasFallback = [];

const isDbConnected = () => {
    const mongoose = require('mongoose');
    return mongoose.connection && mongoose.connection.readyState === 1;
};

/**
 * STATUS DA API
 */
router.get('/status', (req, res) => {
    console.log('📊 Verificando status da API...');
    
    const status = {
        status: 'online',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: process.version,
        platform: process.platform,
        port: process.env.PORT || 3000
    };
    
    res.json(status);
});

/**
 * STATUS DO BANCO DE DADOS
 */
router.get('/database', async (req, res) => {
    console.log('🗄️ Verificando status do banco de dados...');
    
    try {
        const mongoose = require('mongoose');
        const dbState = mongoose.connection.readyState;
        
        const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
        
        const databaseStatus = {
            connection: 'MongoDB Atlas',
            status: states[dbState],
            isConnected: dbState === 1,
            mongooseState: dbState,
            timestamp: new Date().toISOString()
        };
        
        console.log(`📊 Status do BD: ${databaseStatus.status}`);
        res.json(databaseStatus);
        
    } catch (error) {
        console.error('❌ Erro ao verificar banco:', error.message);
        res.status(500).json({
            error: 'Erro ao verificar banco de dados',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * ROTAS DE TAREFAS COM MONGODB - DESCOMENTADAS!
 * ==============================================
 */

/**
 * LISTAR TAREFAS
 */
router.get('/tarefas', async (req, res) => {
    try {
        console.log('📋 Listando tarefas do MongoDB...');
        if (!isDbConnected()) {
            console.log('⚠️ Banco desconectado - retornando tarefas do fallback em memória');
            return res.json({
                success: true,
                source: 'fallback',
                data: tarefasFallback.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao)),
                total: tarefasFallback.length,
                timestamp: new Date().toISOString()
            });
        }

        const tarefas = await Tarefa.find().sort({ dataCriacao: -1 });

        res.json({
            success: true,
            source: 'mongodb',
            data: tarefas,
            total: tarefas.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Erro ao buscar tarefas',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * CRIAR TAREFA
 */
router.post('/tarefas', async (req, res) => {
    try {
        console.log('➕ Criando nova tarefa no MongoDB...');
        console.log('Dados recebidos:', req.body);
        
        const { titulo, descricao, prioridade } = req.body;
        
        if (!titulo) {
            return res.status(400).json({
                success: false,
                error: 'Título é obrigatório',
                timestamp: new Date().toISOString()
            });
        }
        // Se o BD estiver desconectado, salva no fallback em memória
        if (!isDbConnected()) {
            const local = {
                _id: `local-${Date.now()}`,
                titulo,
                descricao: descricao || '',
                prioridade: prioridade || 'media',
                concluida: false,
                dataCriacao: new Date().toISOString(),
                offline: true
            };
            tarefasFallback.push(local);
            console.log('⚠️ Banco desconectado - tarefa salva no fallback em memória', local._id);
            return res.status(201).json({
                success: true,
                source: 'fallback',
                message: 'Banco indisponível: tarefa salva localmente (offline)',
                data: local,
                timestamp: new Date().toISOString()
            });
        }

        const novaTarefa = new Tarefa({
            titulo,
            descricao: descricao || '',
            prioridade: prioridade || 'media',
            concluida: false
        });

        const tarefaSalva = await novaTarefa.save();

        console.log('✅ Tarefa salva no MongoDB:', tarefaSalva._id);

        res.status(201).json({
            success: true,
            source: 'mongodb',
            message: 'Tarefa criada com sucesso!',
            data: tarefaSalva,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Erro ao criar tarefa:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao criar tarefa',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * ATUALIZAR TAREFA
 */
router.put('/tarefas/:id', async (req, res) => {
    try {
        const { id } = req.params;
        console.log(`🔄 Atualizando tarefa ${id} no MongoDB...`);
        
        const { titulo, descricao, concluida, prioridade } = req.body;
        if (!isDbConnected()) {
            // tenta atualizar no fallback
            const idx = tarefasFallback.findIndex(t => String(t._id) === String(id) || String(t.id) === String(id));
            if (idx === -1) {
                return res.status(404).json({ success: false, error: 'Tarefa não encontrada (fallback)', timestamp: new Date().toISOString() });
            }
            tarefasFallback[idx] = {
                ...tarefasFallback[idx],
                titulo: titulo || tarefasFallback[idx].titulo,
                descricao: descricao !== undefined ? descricao : tarefasFallback[idx].descricao,
                concluida: concluida !== undefined ? concluida : tarefasFallback[idx].concluida,
                prioridade: prioridade || tarefasFallback[idx].prioridade,
                dataAtualizacao: new Date().toISOString()
            };
            return res.json({ success: true, message: 'Tarefa atualizada no fallback (offline)', data: tarefasFallback[idx], timestamp: new Date().toISOString() });
        }

        const tarefaAtualizada = await Tarefa.findByIdAndUpdate(
            id,
            {
                titulo,
                descricao,
                concluida,
                prioridade,
                dataAtualizacao: new Date()
            },
            { new: true, runValidators: true }
        );

        if (!tarefaAtualizada) {
            return res.status(404).json({
                success: false,
                error: 'Tarefa não encontrada',
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            success: true,
            message: `Tarefa atualizada com sucesso!`,
            data: tarefaAtualizada,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Erro ao atualizar tarefa',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * DELETAR TAREFA
 */
router.delete('/tarefas/:id', async (req, res) => {
    try {
        const { id } = req.params;
        console.log(`🗑️ Deletando tarefa ${id} do MongoDB...`);
        if (!isDbConnected()) {
            const idx = tarefasFallback.findIndex(t => String(t._id) === String(id) || String(t.id) === String(id));
            if (idx === -1) {
                return res.status(404).json({ success: false, error: 'Tarefa não encontrada (fallback)', timestamp: new Date().toISOString() });
            }
            const removed = tarefasFallback.splice(idx, 1)[0];
            return res.json({ success: true, message: 'Tarefa removida do fallback (offline)', data: removed, timestamp: new Date().toISOString() });
        }

        const tarefaRemovida = await Tarefa.findByIdAndDelete(id);

        if (!tarefaRemovida) {
            return res.status(404).json({
                success: false,
                error: 'Tarefa não encontrada',
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            success: true,
            message: `Tarefa deletada com sucesso!`,
            data: tarefaRemovida,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Erro ao deletar tarefa',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;