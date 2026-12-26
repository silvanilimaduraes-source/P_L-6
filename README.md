# P.LBIT Remote — projeto inicial

Este projeto contém:
- `android/`: aplicativo Android (WebView) que solicita permissão de câmera/microfone.
- `server/`: servidor de sinalização WebRTC e site remoto.
- `web/sender.html`: página de transmissão carregada pelo aplicativo.

## Importante
O app transmite somente depois que a pessoa no celular concede a permissão e toca em **Iniciar transmissão**. O indicador de transmissão fica visível e há botão para parar. Não há gravação automática.

## Como executar o servidor
Requer Node.js 18 ou superior.

```bash
cd server
npm install
npm start
```

Por padrão, o servidor escuta na porta 3000. Para uso real pela internet, publique atrás de HTTPS (por exemplo, em um VPS com proxy reverso). Câmera no navegador/WebView e WebRTC exigem contexto seguro: HTTPS ou localhost.

Copie `web/sender.html` e `web/remote.html` para `server/public/` antes de iniciar (ou use o script de cópia abaixo):
```bash
mkdir -p server/public
cp web/*.html server/public/
```

Abra `https://SEU-DOMINIO/remote.html` no navegador para visualizar. O aplicativo deve carregar `https://SEU-DOMINIO/sender.html`.

## Configurar o Android
Edite `android/app/src/main/java/com/plbit/remote/MainActivity.java` e substitua `https://SEU-DOMINIO` pela URL HTTPS do seu servidor.
Abra a pasta `android` no AndroidIDE/Android Studio e compile o APK.

## Pareamento
O app mostra um código de sala. Digite o mesmo código no site remoto. Compartilhe esse código apenas com quem deve assistir.

## Limitações da versão inicial
- O servidor faz sinalização WebRTC; a mídia é transmitida diretamente entre os dispositivos quando a rede permite.
- Algumas redes exigem um servidor TURN para conectar. Configure um TURN confiável para uso em redes restritivas.
- Use somente em aparelhos próprios ou com consentimento claro de quem está sendo filmado.
