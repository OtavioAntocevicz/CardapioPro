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
          <li>Nome do restaurante, cardápios, pratos, preços, fotos e links de redes sociais que você cadastrar.</li>
          <li>WhatsApp e mensagem, quando você abre um chamado no Suporte ou pede um plano.</li>
          <li>Plano contratado e o histórico de mudanças de plano.</li>
        </ul>
        <p>Nome, visual, pratos disponíveis, preços e fotos do cardápio ativo são públicos.</p>
      </LegalSection>
      <LegalSection title="Dados de quem visita um cardápio">
        <p>
          Não pedimos nome, email nem telefone. Como em qualquer site, os servidores registram dados
          técnicos do acesso, como endereço IP, data e tipo de navegador, para segurança e funcionamento.
        </p>
      </LegalSection>
      <LegalSection title="Para que usamos e com que base">
        <ul>
          <li>Criar a conta, publicar o cardápio e atender chamados: execução do contrato com você.</li>
          <li>Proteger o serviço contra fraude e abuso: legítimo interesse.</li>
          <li>Guardar registros que a lei exige: obrigação legal.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Com quem compartilhamos">
        <p>
          Usamos o Supabase para login, banco de dados e fotos, e a Vercel para hospedar o site. Eles tratam
          os dados para prestar esse serviço e podem fazer isso fora do Brasil. Também podemos entregar
          dados a autoridades quando a lei obrigar.
        </p>
        <p>
          Algumas fontes do site são carregadas do Google Fonts. Ao abrir a página, o navegador informa ao
          Google o endereço IP e dados técnicos do acesso.
        </p>
      </LegalSection>
      <LegalSection title="O que fica no seu aparelho">
        <p>
          O navegador guarda a sessão de quem entrou no painel, a escolha entre tema claro e escuro, o
          último cardápio aberto e uma cópia do aplicativo para abrir mais rápido. Você pode apagar tudo
          limpando os dados do site.
        </p>
      </LegalSection>
      <LegalSection title="Por quanto tempo guardamos">
        <p>
          Enquanto a conta existir. Depois do pedido de exclusão, apagamos a conta e o conteúdo, exceto o
          que a lei mandar guardar. Cópias de segurança podem levar mais algum tempo para expirar.
        </p>
      </LegalSection>
      <LegalSection title="Seus direitos">
        <p>
          Pela LGPD, você pode pedir confirmação, acesso, correção, cópia e exclusão dos seus dados, e se
          opor a um uso. Boa parte você corrige direto no painel. Para o resto, abra um chamado no Suporte.
          Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </LegalSection>
      <LegalSection title="Contato">
        <LegalContact />
      </LegalSection>
    </LegalLayout>
  )
}
