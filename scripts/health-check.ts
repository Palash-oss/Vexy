#!/usr/bin/env bun
import axios from 'axios';
import { execSync } from 'child_process';

const URLS = {
    ollama: 'http://localhost:11434/api/tags',
    livekit: 'http://localhost:7880',
    redis: 'http://localhost:6379' // Note: Redis isn't HTTP, but we can check if port is open
};

async function checkHealth() {
    console.log('🔍 Starting Vexy Monolith Health Check...\n');

    // 1. Ollama Check
    try {
        const ollama = await axios.get(URLS.ollama);
        console.log('✅ Ollama: Online');
        console.log(`   Models Available: ${ollama.data.models.length}`);
    } catch (e) {
        console.log('❌ Ollama: Offline');
    }

    // 2. Docker Check
    try {
        const docker = execSync('docker ps --format "{{.Names}}"').toString();
        const containers = ['vexy-ollama', 'vexy-redis', 'vexy-livekit'];
        containers.forEach(c => {
            if (docker.includes(c)) console.log(`✅ Container ${c}: Running`);
            else console.log(`❌ Container ${c}: Stopped`);
        });
    } catch (e) {
        console.log('❌ Docker: Not accessible');
    }

    // 3. GPU Check
    try {
        const nvidia = execSync('nvidia-smi --query-gpu=name,memory.total --format=csv,noheader').toString();
        console.log(`✅ GPU Detected: ${nvidia.trim()}`);
    } catch (e) {
        console.log('⚠️ GPU: No NVIDIA GPU detected via nvidia-smi');
    }

    console.log('\n🚀 Health check complete.');
}

checkHealth();
