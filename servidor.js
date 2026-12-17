const http = require("http");
const fs = require("fs");
const path = require("path");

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
    const urlLimpa = pedido.url.split("?")[0];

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

const PORTA = process.env.PORT || 3000;

servidor.listen(PORTA, () => {
    console.log("Servidor rodando na porta " + PORTA);
});