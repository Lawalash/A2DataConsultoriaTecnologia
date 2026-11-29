# A2 Data Consultoria e Tecnologia - Project Overview

Este documento serve como introdução ao projeto **A2DataConsultoriaTecnologia** para auxiliar IAs e desenvolvedores a entenderem a arquitetura, objetivos e funcionalidades do sistema.

## Objetivo do Projeto
O projeto consiste no site oficial (Landing Page / Plataforma Web) da **A2 Data Consultoria e Tecnologia**. O objetivo principal é apresentar os serviços, soluções e cases de sucesso da empresa, além de atuar como uma máquina de captação de leads e monitoramento de tráfego, integrando tudo a um painel administrativo.

## Arquitetura e Tecnologias (Stack)
- **Frontend:** React.js (criado originalmente com Create React App).
- **Roteamento:** React Router DOM v7 (gerencia a navegação entre Home, Soluções, Cases e Admin).
- **Estilização:** CSS puro e global (com arquivos CSS por componente/seção).
- **Ícones e UI:** `lucide-react` e `react-icons`.
- **Animações e Componentes Extras:** `react-responsive-carousel` para carrosséis de imagens ou depoimentos.
- **Backend as a Service (BaaS):** Supabase (utilizado para banco de dados e autenticação via API). As variáveis de ambiente estão configuradas nos arquivos `.env`.

## Estrutura de Diretórios
O projeto segue uma estrutura modular padrão do React:
- `/src/components`: Componentes reutilizáveis como `Header`, `WhatsAppFloat`, `PreScreeningModal` (modal de captura) e `Sidebar`.
- `/src/components/sections`: As diferentes seções que compõem a Landing Page principal (Ex: Hero, Soluções, Cases, Como Funciona, Fundador, FAQ, Contato, Footer).
- `/src/pages`: 
  - `Home`: Página inicial consolidada.
  - `Solutions`: Páginas dinâmicas de soluções (`/solucoes/:slug`).
  - `Cases`: Páginas dinâmicas de cases de sucesso (`/cases/:slug`).
  - `Admin`: Painel administrativo protegido (`/admin`).
- `/src/services`: Camada de comunicação com o backend (Supabase), contendo `leadsService.js` (gerenciamento de formulários/leads) e `analyticsService.js` (rastreamento de dados de acesso).
- `/src/data`: Possivelmente armazena mocks ou dados estáticos de casos e soluções.
- `/src/lib`: Contém as configurações de integração, como `supabaseClient.js`.

## Principais Funcionalidades

1. **Apresentação Institucional (Landing Page):**
   - Apresenta de forma visual e atrativa as soluções da empresa e a metodologia (Como Funciona).
   - Sessão de Cases de sucesso e FAQ.
   - Apresentação do Fundador.

2. **Captação de Leads e Contato:**
   - Formulário de contato embutido na página (`ContactSection`).
   - Modal de Pré-Triagem (`PreScreeningModal`) que qualifica leads de forma inteligente.
   - Botão flutuante para contato direto via WhatsApp (`WhatsAppFloat`).
   - Todos os leads são salvos no banco de dados do Supabase (`leadsService`).

3. **Painel Administrativo (`/admin`):**
   - Interface separada para gerenciar os dados captados.
   - Possui rotas isoladas e layout específico (sem o Header principal da página).

4. **Analytics e Rastreamento:**
   - O projeto possui um módulo próprio de analytics (`analyticsService.js`) que envia informações sobre o comportamento do usuário e visualizações de página diretamente para o Supabase.

## Fluxo de Navegação e Layout
- O arquivo `App.js` gerencia duas arquiteturas de layout:
  - **PublicLayout:** Inclui o `Header`, as páginas públicas e o botão flutuante do WhatsApp.
  - **AdminLayout:** Um layout limpo para o painel de controle.

## Como as IAs devem atuar neste projeto
- **Padrão de Código:** O CSS é modularizado por componente. Ao criar novos componentes, crie um arquivo `.jsx` e um `.css` correspondente na mesma pasta.
- **Backend:** Todas as chamadas para o banco de dados e backend devem ser feitas através de funções centralizadas na pasta `/src/services`, utilizando o cliente Supabase configurado em `src/lib/supabaseClient.js`.
- **Rotas:** A adição de novas páginas públicas deve seguir a estrutura no `PublicLayout` em `App.js`.
