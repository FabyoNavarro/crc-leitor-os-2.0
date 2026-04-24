export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const { base64 } = req.body;

  if (!base64) {
    return res.status(400).json({ error: 'PDF não enviado.' });
  }

  const prompt = `Você é um extrator de dados de Ordens de Serviço (OS) de uma empresa de conserto de artigos de couro.

Analise o documento e extraia os campos abaixo. Responda APENAS com JSON puro, sem markdown, sem explicação, sem texto extra:

{
  "empresa": "nome da empresa prestadora",
  "os_numero": "número da OS",
  "cliente_nome": "nome completo do cliente",
  "cliente_telefone": "telefone do cliente",
  "cliente_email": "email do cliente",
  "equipamento": "descrição do objeto deixado para conserto",
  "problema": "problema relatado",
  "servico": "serviço a ser executado",
  "data_entrada": "data de entrada dd/mm/aaaa",
  "data_prevista": "data prevista de conclusão dd/mm/aaaa",
  "total": "valor total com R$",
  "parcelas": [
    { "data": "dd/mm/aaaa", "valor": "R$ 0,00", "forma": "PIX" }
  ]
}

Se um campo não existir, use "". Para parcelas sem dados, use [].`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: base64 }
            },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({ error: data?.error?.message || 'Erro na API Anthropic' });
    }

    const raw = data.content.map(i => i.text || '').join('');
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    return res.status(200).json(parsed);

  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erro interno.' });
  }
}
