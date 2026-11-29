# A2 DataPoint

## Resumo Executivo
O A2 DataPoint é um sistema web responsivo e independente criado para o controle de ponto eletrônico de colaboradores via celular. Originalmente extraído do projeto legado "A2 FORM Controller", foi reestruturado para focar na jornada de trabalho, segurança e gestão de recursos humanos. A aplicação exige a geolocalização do usuário para validar o acesso no raio da empresa e captura uma foto como evidência visual auditável. Conta também com banco de horas em tempo real e painéis de administração gerencial.

## Problema Resolvido
Elimina a necessidade de equipamentos físicos caros de ponto e substitui planilhas manuais. Resolve os problemas de fraude no controle de horários de entrada, almoço e saída, assegurando a autenticidade do registro através de barreiras geográficas (geofencing) e fotos no momento do registro. Além disso, automatiza o cálculo de horas extras e compensações.

## Público-Alvo
- **Colaboradores em geral** (enfermeiros, técnicos, auxiliares de serviços gerais) que utilizam a interface mobile para registrar suas jornadas e acompanhar saldos.
- **Administradores / RH** que utilizam o painel web (desktop/tablet) para monitorar históricos, aprovar solicitações e gerir escalas.

## Tecnologias Utilizadas
- **Frontend:** React (v19) com TypeScript, Vite, Tailwind CSS, Shadcn/UI.
- **Backend:** Supabase (Auth, Storage, Edge Functions).
- **Banco de Dados:** PostgreSQL (gerenciado via Supabase com Row Level Security - RLS).
- **Infraestrutura:** Hospedagem frontend na Vercel, e infraestrutura de dados no Supabase.
- **Integrações:** API de Geolocalização (Navigator), getUserMedia (Câmera), Microsoft Authenticator (MFA).

## Principais Funcionalidades
- Registro de ponto digital via celular com geolocalização.
- Bloqueio de ponto fora do raio permitido da base (ILPI).
- Captura de foto como evidência visual (não biométrica).
- Apuração diária e banco de horas acumulado em tempo real.
- Interface de autoatendimento para o colaborador solicitar compensação, folga ou horas extras.
- Painel administrativo de "Gestão Comportamental" para análise de KPIs e inconsistências.
- Gerenciador de escalas customizadas (ex: 12x36, comercial).
- Monitoramento de uso de armazenamento de imagens (Storage).

## Diferenciais
O grande diferencial é a abordagem voltada à transparência e segurança: o sistema não utiliza biometria facial, respeitando as normas de privacidade (LGPD), mas armazena evidências seguras para auditoria. A lógica embarcada suporta janelas complexas de tolerância de horários e apuração inteligente de pausas fracionadas e horas extras, adequadas a escalas hospitalares/clínicas.

## Arquitetura
A arquitetura é baseada em uma Single Page Application (SPA) client-side renderizada com React, que consome os serviços do Supabase diretamente do frontend de forma serverless. Utiliza o Supabase Auth para controle de sessões e RLS (Row Level Security) em nível de banco de dados para garantir a segregação e segurança dos dados dos colaboradores. As lógicas de negócios complexas como apuração de saldo diário rodam através de RPCs (Stored Procedures) no PostgreSQL.

## Fluxo de Uso
1. O colaborador acessa o sistema pelo navegador do smartphone e insere matrícula e senha.
2. Na tela "Meu Ponto", visualiza seu saldo e escala do dia.
3. Ao clicar em "Registrar Ponto", o sistema obtém a localização via GPS. Se validado dentro do raio de tolerância, ativa a câmera.
4. Uma foto é tirada automaticamente e o ponto é registrado e sincronizado na nuvem.
5. No caso de jornadas além do normal, o colaborador pode acessar o menu e enviar uma solicitação de hora extra.
6. O administrador acessa pelo desktop, realiza o login com MFA, visualiza o painel consolidado e gerencia as aprovações pendentes.

## Telas Principais
- Login (Colaborador e Admin).
- Meu Ponto (Interface principal do colaborador - Mobile).
- Extrato / Banco de Horas (Colaborador).
- Formulários de Solicitação (Folga, Compensação, Extra).
- Admin - Gestão Comportamental (Dashboard).
- Admin - Funcionários.
- Admin - Escalas.
- Admin - Histórico Real.
- Admin - Configurações Gerais da Instituição.
- Admin - Monitoramento de Storage.

## Status Atual
Produção / Homologação (Fase 5 de Banco de Horas concluída com deploy configurado).

## Cliente
Aconchego dos Avós (Instituição de Longa Permanência para Idosos - ILPI).

## Data de Implantação
Finalizado / Preparado em Junho de 2026.

## Resultados Obtidos
Aumento da precisão na contabilização da jornada de trabalho, controle automático do banco de horas reduzindo a carga do RH, diminuição de riscos trabalhistas com geração de evidências para auditoria, e modernização da comunicação entre equipe de campo e administração.

## Prints e Evidências
*(Espaço reservado para inserção das imagens e capturas de tela do layout responsivo e mobile-first, incluindo a tela do Totem, Meu Ponto e os dashboards de Gestão Comportamental).*

## Possíveis Evoluções Futuras
- Integração via API para softwares oficiais de folha de pagamento e contabilidade.
- Aplicativo Mobile Nativo para Android e iOS, com recebimento de Push Notifications.
- Retomada do módulo clínico (A2 FORM Completo) mantendo o ecossistema integrado.
- Módulo de assinatura eletrônica dos espelhos de ponto pelo colaborador.

## Resumo para Portfólio
O A2 DataPoint é um robusto sistema web de ponto eletrônico focado em segurança e mobilidade. Desenvolvido para a ILPI Aconchego dos Avós, a aplicação valida a localização via GPS (geofencing) e captura foto-evidência no momento da batida. O sistema dispõe de um completo painel administrativo, gestão de escalas variadas e banco de horas em tempo real. Construído com a stack moderna React e Supabase, é uma solução ponta a ponta para otimizar o fluxo do RH e trazer autonomia aos colaboradores.

## Resumo para LinkedIn
Apresento com orgulho um dos meus projetos mais complexos: o A2 DataPoint! 🚀 Trata-se de uma aplicação de ponto eletrônico responsiva criada para eliminar os gargalos operacionais no RH. Desenvolvido em React e Supabase, a plataforma traz controle de geofencing (raio permitido), captura fotográfica segura para auditoria, sistema de banco de horas dinâmico com regras de janelas e uma área de autoatendimento para compensações de escalas como a 12x36. Mais segurança, transparência e zero planilhas na hora de gerenciar equipes em campo e clínicas. Confira os detalhes no meu portfólio! #React #Supabase #Typescript #RHTech #GestaoDePessoas #WebDev

## Tags
React, Supabase, Controle de Ponto, Geofencing, Banco de Horas, RH Tech, SPA, TailwindCSS, TypeScript, SaaS, Gestão de Escalas.
