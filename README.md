# Rosalie · Planner & Finanças

Rosalie é um projeto acadêmico para organizar a rotina e planejar as finanças pessoais em um só lugar. A distribuição atual é por **APK para Android 10 ou superior**, com interface em português.

Não há publicação do aplicativo como site. O navegador é usado apenas no desenvolvimento local. A conta, os registros financeiros e as fotos usam Supabase; o cofre opcional do ciclo fica no dispositivo.

## Funcionalidades

- Dashboard com resumo financeiro e composição do orçamento mensal.
- Cadastro de renda mensal média, receitas extras, despesas e contas fixas.
- Controle de cartões, compras parceladas, faturas e pagamentos.
- Planner com calendário, compromissos, tarefas, hábitos e anotações.
- Acompanhamento opcional do ciclo menstrual em um cofre local com frase secreta.
- Lista de desejos com fotos e reserva de valores para compras futuras.
- Gráficos e análises dos gastos.
- Personalização do nome e da foto de perfil, exportação de registros e limpeza dos dados locais.

## Tecnologias

React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide, Capacitor 8 e Supabase.

## Como rodar localmente

Você precisa de Git, npm e Node.js 22 (a partir da versão 22.12) ou 24.

```bash
git clone https://github.com/emylygaby/Rosalie.git
cd Rosalie
npm ci
npm run dev
```

Abra o endereço exibido no terminal, normalmente **http://127.0.0.1:5173**, e clique em **Conhecer a demonstração**.

No modo de demonstração, não é necessário criar uma conta, configurar o Supabase ou criar um arquivo `.env`. Os exemplos e suas alterações ficam salvos no navegador. Use dados fictícios para experimentar as funcionalidades.

Se você já tiver um `.env` com uma configuração do Supabase, deixe `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_ANON_KEY` vazias para executar somente a demonstração local.

No PowerShell, caso o comando `npm` seja bloqueado, use `npm.cmd` nos mesmos comandos:

```powershell
npm.cmd ci
npm.cmd run dev
```

## Outros comandos

```bash
npm test          # Executa os testes automatizados
npm run build:native  # Prepara a interface interna do APK; exige Supabase
npm run check:preview # Confere que o build de produção bloqueia o navegador
```

Para executar os testes de navegação, tenha o Google Chrome instalado e rode `npm run test:e2e`. A configuração atual desses testes usa comandos do Windows.

## APK Android

O projeto Android fica em `android/`. Com JDK 21 e Android SDK 36 configurados, use `npm run android:build` para gerar o APK de testes em `releases/android/`. O comando reconstrói a interface e sincroniza o Capacitor antes da compilação.

Para distribuir, configure sua keystore e use `npm run android:release`. Cadastro e recuperação usam códigos digitados no próprio app; os modelos de e-mail precisam ser configurados no Supabase.

O passo a passo está em [docs/PRODUCAO.txt](docs/PRODUCAO.txt), e as mudanças em [docs/ENTREGA-1.4.txt](docs/ENTREGA-1.4.txt). Os diretórios `desktop/` e `ios/` pertencem à preparação anterior e não integram a entrega atual. APK não instala no iPhone ou no Windows.
