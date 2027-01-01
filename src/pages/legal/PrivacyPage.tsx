import { LegalContact, LegalLayout, LegalSection } from '@/layouts/LegalLayout'

export function PrivacyPage() {
  return (
    <LegalLayout title="Política de privacidade">
      <LegalSection title="Resumo">
        <p>
          Guardamos o necessário para o restaurante entrar no painel e publicar o cardápio. Quem só abre um
          cardápio não faz cadastro. Não vendemos dados nem usamos cookies de publicidade.
        </p>
      </LegalSection>
      <LegalSection title="Dados de quem tem conta">
        <ul>
          <li>Email e senha, para entrar no painel. A senha é guardada de forma cifrada e não temos como lê-la.</li>
          <li>WhatsApp informado no cadastro, para falarmos com você sobre a conta, o plano e a cobrança. Ele não aparece no cardápio.</li>
          <li>Data do último uso do painel, para oferecer ajuda a quem parou de usar.</li>
          <li>Nome do restaurante, cardápios, categorias, pratos, preços, fotos e links de redes sociais que você cadastrar.</li>
          <li>Endereço, telefone, WhatsApp e horário do restaurante, se você preencher.</li>
          <li>WhatsApp e mensagem, quando você abre um chamado no Suporte ou pede um plano.</li>
          <li>Anotações nossas sobre o atendimento e o que foi combinado com você.</li>
          <li>Plano contratado e o histórico de mudanças de plano.</li>
        </ul>
        <p>
          São públicos o nome, o visual, os links, o endereço, os telefones e o horário do restaurante, e as categorias e os pratos disponíveis do
          cardápio ativo. Toda foto enviada pode ser vista por quem tiver o endereço dela, mesmo que o prato
          esteja indisponível.
        </p>
      </LegalSection>
      <LegalSection title="Dados de quem visita um cardápio">
        <p>
          Para ver o cardápio, não pedimos nome, email nem telefone. Como em qualquer site, os servidores registram dados
          técnicos do acesso, como endereço IP, data e tipo de navegador, para segurança e funcionamento.
        </p>
        <p>
          Contamos quantos acessos cada cardápio teve por dia. Guardamos só o total, por até 400 dias, sem nada que identifique
          quem visitou.
        </p>
        <p>
          Quando uma página falha, registramos o erro, a página e o tipo de navegador para corrigir o
          problema, sem identificar quem estava usando. Registros sem repetição há mais de 30 dias
          são apagados em limpezas automáticas.
        </p>
      </LegalSection>
      <LegalSection title="Para que usamos e com que base">
        <ul>
          <li>Criar a conta, publicar o cardápio e atender chamados: execução do contrato com você.</li>
          <li>Avisar sobre vencimento e oferecer ajuda pelo WhatsApp do cadastro: execução do contrato e legítimo interesse.</li>
          <li>Proteger o serviço contra fraude e abuso: legítimo interesse.</li>
          <li>Guardar registros que a lei exige: obrigação legal.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Com quem compartilhamos">
        <p>
          Estes fornecedores tratam dados para o serviço funcionar e podem fazer isso fora do Brasil:
        </p>
        <ul>
          <li>Supabase: login, banco de dados e fotos.</li>
          <li>Cloudflare e Vercel: hospedagem do site.</li>
          <li>WhatsApp (Meta): só quando você toca em um link de conversa.</li>
          <li>Google (Gmail): envio de emails da conta, como o de recuperação de senha.</li>
        </ul>
        <p>
          Quando o visual de um cardápio usa uma letra do Google Fonts, o navegador busca a fonte lá e, quando o
          restaurante ainda usa uma capa da nossa antiga galeria, a imagem no Unsplash. Esses serviços recebem o endereço IP e dados
          técnicos do acesso.
        </p>
        <p>Também podemos entregar dados a autoridades quando a lei obrigar.</p>
      </LegalSection>
      <LegalSection title="O que fica no seu aparelho">
        <p>
          O navegador guarda a sessão de quem entrou no painel, o último cardápio aberto, o dia do último acesso a cada cardápio e uma cópia do aplicativo para abrir mais rápido. Você pode apagar tudo
          limpando os dados do site.
        </p>
      </LegalSection>
      <LegalSection title="Por quanto tempo guardamos">
        <p>
          Enquanto a conta existir. Depois do pedido de exclusão, apagamos a conta e o conteúdo, exceto o
          que a lei mandar guardar. Fotos trocadas ou
          de pratos excluídos são apagadas na hora. As trocadas antes de 28 de dezembro de 2026 podem
          continuar guardadas até a exclusão da conta, mas você pode pedir que sejam apagadas antes. Cópias de segurança podem levar mais algum tempo para expirar.
        </p>
      </LegalSection>
      <LegalSection title="Seus direitos">
        <p>
          Pela LGPD, você pode pedir confirmação, acesso, correção, portabilidade e exclusão dos seus dados,
          saber com quem são compartilhados e se opor a um uso. Boa parte você corrige direto no painel. Para
          o resto, escreva para o email abaixo, mesmo que não tenha conta. Você também pode reclamar à
          Agência Nacional de Proteção de Dados (ANPD).
        </p>
      </LegalSection>
      <LegalSection title="Contato">
        <LegalContact />
      </LegalSection>
    </LegalLayout>
  )
}
