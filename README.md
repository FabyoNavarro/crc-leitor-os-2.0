# CRC Couro — Leitor de OS

## Estrutura do projeto

```
crc-leitor-os/
├── api/
│   └── processar.js       ← backend seguro (chave da API fica aqui)
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
└── vercel.json
```

## Como publicar no Vercel

### 1. Suba o projeto no GitHub
- Crie um repositório no GitHub
- Faça upload de todos os arquivos mantendo a estrutura de pastas acima

### 2. Importe no Vercel
- Acesse https://vercel.com
- Clique em **Add New → Project**
- Conecte sua conta do GitHub e selecione o repositório
- Clique em **Deploy**

### 3. Adicione a chave da API
- No painel do projeto no Vercel, vá em **Settings → Environment Variables**
- Adicione:
  - **Name:** `ANTHROPIC_API_KEY`
  - **Value:** sua chave da API da Anthropic (começa com `sk-ant-...`)
- Clique em **Save**
- Vá em **Deployments** e clique em **Redeploy** para aplicar

### 4. Acesse
- O Vercel gera um link tipo: `https://crc-leitor-os.vercel.app`
- Funciona em qualquer dispositivo com internet

## Onde pegar a chave da API
- Acesse: https://console.anthropic.com/settings/keys
- Crie uma nova chave e copie
