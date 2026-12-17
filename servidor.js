const http = require("http");
const fs = require("fs");

const servidor = http.createServer((pedido, resposta) => {
    resposta.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });

    if (pedido.url === "/regras") {
        const paginaRegras = fs.readFileSync("regras.html");
        resposta.end(paginaRegras);
        
    } else if (pedido.url === "/jogo") {
        const jogo = fs.readFileSync("jogo.html");
        resposta.end(jogo);
    
    } else {
        const paginaInicial = fs.readFileSync("index.html");
        resposta.end(paginaInicial);
    }
});

const PORTA = process.env.PORT || 3000;

servidor.listen(PORTA, () => {
    console.log("Servidor rodando na porta " + PORTA);
});


