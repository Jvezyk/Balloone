# Controle do Balloone

O firmware recebe movimento e direção de −100 a +100. Movimento positivo avança. Direção positiva gira o chassi para a direita. A roda boba acompanha a curva. Ao soltar um joystick, seu eixo volta a zero. Comandos próximos do centro (até 5%) viram zero. A mistura preserva a proporção entre as rodas nos extremos.

## Testar com o computador

Na raiz, execute no PowerShell:

```powershell
cd firmware
pio run -e native
.\.pio\build\native\program.exe --drive 60 20
cd ..\software
npm install
npm run dev
```

O comando de exemplo retorna 80 para a esquerda e 40 para a direita. No endereço mostrado pelo Vite, clique em **Testar controles**. Arraste o esquerdo para cima e confira as duas saídas positivas. Solte e arraste o direito para a direita para ver as rodas em sentidos opostos. Use uma tela multitoque para combinar os dois controles, ou informe os dois valores na linha de comando. O servidor de desenvolvimento chama o executável C++ local. O modo de bancada independe da placa.

## Perfil de montagem

O perfil pressupõe **uma ESP32-WROVER-DEV com o mapa de câmera da Freenove**, uma OV2640 e um módulo L298N com os dois canais habilitados por ENA e ENB. Confira o mapa da sua revisão antes de ligar. Os GPIOs a seguir são sinais lógicos. Não são saídas de alimentação dos motores.

| L298N | GPIO escolhido | Função |
| --- | --- | --- |
| IN1 | 13 | Roda esquerda, avanço |
| IN2 | 14 | Roda esquerda, ré |
| IN3 | 32 | Roda direita, avanço |
| IN4 | 33 | Roda direita, ré |

Use referência GND comum entre controlador e ponte. O PWM atua nas entradas IN1–IN4. O perfil pressupõe esses GPIOs livres e ENA/ENB habilitados no módulo. O mapa da OV2640 está em [Freenove, Cam Pin](https://docs.freenove.com/projects/fnk0047/en/latest/fnk0047/codes/C/Preface.html#cam-pin).

## Rodar com a placa

1. Na pasta firmware, execute `pio run -e wrover_cam` para compilar. Com a placa conectada por USB, execute `pio run -e wrover_cam -t upload` e abra `pio device monitor -b 115200`. Pressione reset e acompanhe o diagnóstico. A placa gera a senha uma vez e a guarda na memória persistente. O monitor mostra a mesma senha após cada reinício enquanto essa memória for preservada.
2. Conecte o computador à rede **Balloone** com a senha impressa no monitor. A ESP32 atende em 192.168.4.1. A câmera e os comandos usam servidores distintos.
3. Na pasta software, interrompa o Vite se estiver aberto e rode no PowerShell:

   ```powershell
   $env:BALLOONE_HARDWARE = "1"
   npm run dev
   ```

4. Abra o endereço local exibido pelo Vite. Confira a câmera e aguarde a conexão automática e teste os joysticks com as rodas suspensas. Aplique pouco movimento em cada sentido. Solte o controle, confira a parada e depois verifique o botão **Parar**. Com as rodas ainda suspensas, teste a perda da conexão. A tarefa de motores zera a saída após 300 ms sem comando válido e verifica o tempo a cada 10 ms. Os valores no painel indicam comandos enviados às rodas, não velocidade medida.
5. Para voltar à bancada, encerre o Vite, execute `Remove-Item Env:BALLOONE_HARDWARE` e inicie `npm run dev` novamente.

No celular conectado ao Wi-Fi Balloone, abra `http://192.168.4.1/`. O painel recebe vídeo MJPEG contínuo de `http://192.168.4.1:82/stream`. No computador, o Vite encaminha `/stream` ao mesmo serviço. A foto individual continua em `http://192.168.4.1:81/frame`. Os comandos seguem pela porta 80.

### LEDs da placa perfurada

- D1 vermelho (GPIO15) permanece aceso desde o início do firmware.
- D2 verde (GPIO2) acende quando um dispositivo entra na rede Balloone e apaga quando ele sai ou o ponto de acesso para. Fechar o navegador pode manter o dispositivo na rede e o LED aceso.

A configuração admite um dispositivo por vez. Cada saída é ativa em nível alto. Os eventos de Wi-Fi atualizam o indicador mesmo durante o streaming. O LED vermelho depende da execução do programa e não mede a tensão da bateria.
