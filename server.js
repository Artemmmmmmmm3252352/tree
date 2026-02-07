// Простой Express сервер для удаления ключей из файла
// Запуск: node server.js

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Endpoint для удаления ключа из файла
app.post('/api/remove-key', (req, res) => {
  const { key } = req.body;

  if (!key) {
    return res.status(400).json({ error: 'Key is required' });
  }

  try {
    // Путь к файлу keys.txt в корне проекта
    const keysFilePath = path.join(__dirname, 'keys.txt');
    
    if (!fs.existsSync(keysFilePath)) {
      return res.status(404).json({ error: 'Keys file not found' });
    }
    
    // Читаем файл
    let keysContent = fs.readFileSync(keysFilePath, 'utf-8');
    
    // Удаляем ключ из списка
    const keys = keysContent
      .split('\n')
      .map(k => k.trim())
      .filter(k => k.length > 0 && k !== key.trim());
    
    // Записываем обратно в файл
    fs.writeFileSync(keysFilePath, keys.join('\n') + '\n', 'utf-8');
    
    // Также обновляем файл в public
    const publicKeysFilePath = path.join(__dirname, 'public', 'keys.txt');
    if (fs.existsSync(publicKeysFilePath)) {
      fs.writeFileSync(publicKeysFilePath, keys.join('\n') + '\n', 'utf-8');
    }
    
    console.log(`Key removed: ${key}`);
    return res.status(200).json({ success: true, remainingKeys: keys.length });
  } catch (error) {
    console.error('Error removing key from file:', error);
    return res.status(500).json({ error: 'Failed to remove key from file' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
