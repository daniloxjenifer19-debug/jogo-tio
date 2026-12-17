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
let jogadores = [];

function sincronizarSala() {
    jogadores = jogadores.filter((cliente) => cliente.readyState === WebSocket.OPEN);
    jogadores.forEach((cliente, idx) => {
        cliente.send(JSON.stringify({ t: "room", n: jogadores.length, i: idx }));
    });
}

wss.on("connection", (ws) => {
    ws.on("message", (bruto) => {
        let msg;
        try {
            msg = JSON.parse(bruto.toString());
        } catch (_) {
            return;
        }

        if (msg.t === "join") {
            if (!jogadores.includes(ws)) {
                if (jogadores.length >= 2) return;
                jogadores.push(ws);
            }
            sincronizarSala();
        } else if (msg.t === "leave") {
            jogadores = jogadores.filter((cliente) => cliente !== ws);
            sincronizarSala();
        } else if (["s", "h", "k", "a", "f"].includes(msg.t)) {
            jogadores.forEach((outro) => {
                if (outro !== ws && outro.readyState === WebSocket.OPEN) {
                    outro.send(JSON.stringify(msg));
                }
            });
        }
    });

    ws.on("close", () => {
        const estavaNaSala = jogadores.includes(ws);
        jogadores = jogadores.filter((cliente) => cliente !== ws);
        if (estavaNaSala) sincronizarSala();
    });
});

const PORTA = process.env.PORT || 3000;

servidor.listen(PORTA, () => {
    console.log("Servidor rodando na porta " + PORTA);
});