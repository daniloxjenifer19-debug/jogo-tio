const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

function enviarArquivo(resposta, nomeArquivo) {
    const caminho = path.join(__dirname, nomeArquivo);
    fs.readFile(caminho, (erro, dados) => {
        if (erro) {
            resposta.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            resposta.end("Arquivo não encontrado");
            return;
        }
        resposta.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        resposta.end(dados);
    });
}

const servidor = http.createServer((pedido, resposta) => {
    const urlLimpa = (pedido.url || "/").split("?")[0];

    if (urlLimpa === "/regras" || urlLimpa === "/regras.html") {
        enviarArquivo(resposta, "regras.html");
    } else if (urlLimpa === "/jogo" || urlLimpa === "/jogo.html") {
        enviarArquivo(resposta, "jogo.html");
    } else if (urlLimpa === "/tiro" || urlLimpa === "/tiro.html") {
        enviarArquivo(resposta, "tiro.html");
    } else if (urlLimpa === "/" || urlLimpa === "/index.html") {
        enviarArquivo(resposta, "index.html");
    } else {
        resposta.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        resposta.end("Página não encontrada");
    }
});

const wss = new WebSocket.Server({ server: servidor });
let proximoId = 1;
// Mapa: id -> { ws, ativo }
const jogadores = new Map();

function broadcast(payload, excluirId = null) {
    const texto = JSON.stringify(payload);
    for (const [id, info] of jogadores.entries()) {
        if (id !== excluirId && info.ws.readyState === WebSocket.OPEN) {
            info.ws.send(texto);
        }
    }
}

function sincronizarJogadores() {
    const ativos = [];
    for (const [id, info] of jogadores.entries()) {
        if (info.ws.readyState === WebSocket.OPEN && info.ativo) {
            ativos.push(id);
        }
    }

    for (const [id, info] of jogadores.entries()) {
        if (info.ws.readyState === WebSocket.OPEN) {
            info.ws.send(JSON.stringify({
                t: "lobby",
                myId: id,
                players: ativos,
                count: ativos.length
            }));
        }
    }
}

wss.on("connection", (ws) => {
    const id = proximoId++;
    jogadores.set(id, { ws, ativo: false });

    ws.on("message", (bruto) => {
        let msg;
        try {
            msg = JSON.parse(bruto.toString());
        } catch (_) {
            return;
        }

        const atual = jogadores.get(id);
        if (!atual) return;

        if (msg.t === "join") {
            atual.ativo = true;
            sincronizarJogadores();
            broadcast({ t: "p_join", id }, id);
        } else if (msg.t === "leave") {
            atual.ativo = false;
            broadcast({ t: "p_leave", id }, id);
            sincronizarJogadores();
        } else if (["s", "h", "k", "a", "f"].includes(msg.t)) {
            // Se houver alvo específico (ex: tiro/dano em um id), manda só pra ele; senão manda pros outros
            if (msg.targetId && jogadores.has(msg.targetId)) {
                const alvo = jogadores.get(msg.targetId);
                if (alvo.ws.readyState === WebSocket.OPEN) {
                    alvo.ws.send(JSON.stringify({ ...msg, fromId: id }));
                }
            } else {
                broadcast({ ...msg, fromId: id }, id);
            }
        }
    });

    ws.on("close", () => {
        const estavaAtivo = jogadores.get(id)?.ativo;
        jogadores.delete(id);
        if (estavaAtivo) {
            broadcast({ t: "p_leave", id });
            sincronizarJogadores();
        }
    });
});

const PORTA = process.env.PORT || 3000;

servidor.listen(PORTA, () => {
    console.log("Servidor rodando na porta " + PORTA);
});