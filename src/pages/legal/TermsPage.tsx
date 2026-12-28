import { LegalContact, LegalLayout, LegalSection } from '@/layouts/LegalLayout'
import { Link } from 'react-router-dom'

export function TermsPage() {
  return (
    <LegalLayout title="Termos de uso">
      <LegalSection title="O que é o CardápioPro">
        <p>
          O CardápioPro permite que um restaurante cadastre pratos, preços e fotos e publique tudo em um
          link aberto ao público. Ao criar uma conta, você concorda com estes termos.
        </p>
      </LegalSection>
      <LegalSection title="Sua conta">
        <ul>
          <li>Você precisa ter 18 anos ou mais e autorização para representar o restaurante.</li>
          <li>Guarde sua senha. O que for feito com ela é tratado como feito por você.</li>
          <li>Avise pelo Suporte ou por email se desconfiar que alguém entrou na sua conta.</li>
        </ul>
      </LegalSection>
      <LegalSection title="O que você publica">
        <p>
          Os textos, preços, fotos e marcas continuam sendo seus. Você nos autoriza a guardá-los e
          mostrá-los no seu cardápio enquanto a conta existir.
        </p>
        <p>
          Você responde pelo conteúdo: preços corretos, informações sobre ingredientes e alergênicos, e
          direito de uso das imagens. Não publique conteúdo ilegal, enganoso ou que viole direitos de
          outras pessoas. Só publique nome, foto ou contato de alguém, como um funcionário, com autorização.
        </p>
        <p>Podemos tirar do ar conteúdo que descumpra estes termos ou a lei.</p>
        <p>
          O pedido, o pagamento e o atendimento acontecem entre o restaurante e o cliente. O CardápioPro
          não participa da venda. No pedido pelo WhatsApp, o site só escreve a mensagem: ela vai do cliente
          direto para o número que você cadastrou, e o pedido só vale quando você confirma.
        </p>
      </LegalSection>
      <LegalSection title="Planos e limites">
        <p>
          Cada plano tem limites de cardápios, categorias e pratos, mostrados na página{' '}
          <Link to="/planos" className="underline underline-offset-4">
            Planos
          </Link>
          . O plano Free não tem custo.
        </p>
        <p>Nos planos pagos:</p>
        <ul>
          <li>O preço é mensal e aparece na página Planos. O pagamento é por Pix, combinado pelo Suporte.</li>
          <li>O plano vale até a data de vencimento mostrada no painel. Não há renovação nem cobrança automática.</li>
          <li>Você pode parar quando quiser. O plano continua até o fim do período pago.</li>
          <li>
            Na primeira contratação, você pode desistir em até 7 dias depois do pagamento e receber o valor
            de volta.
          </li>
          <li>
            Sem renovação, há 3 dias de tolerância. Depois disso, a conta volta aos limites do Free: o
            cardápio e os pratos continuam no ar, mas o visual próprio, o pedido pelo WhatsApp e o QR Code no
            painel ficam desligados até a renovação.
          </li>
          <li>Mudança de preço é avisada por email antes de valer para a próxima renovação.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Funcionamento do serviço">
        <p>
          Trabalhamos para manter o cardápio no ar, mas pode haver interrupções por manutenção, falhas ou
          problemas em fornecedores. Tenha uma versão impressa ou em PDF para emergências e
          guarde uma cópia das suas fotos e textos.
        </p>
      </LegalSection>
      <LegalSection title="Encerramento">
        <p>
          Você pode pedir o encerramento da conta quando quiser, pelo Suporte ou por email. Podemos suspender contas
          que descumpram estes termos ou a lei. Quando for possível, avisamos antes.
        </p>
      </LegalSection>
      <LegalSection title="Mudanças e lei aplicável">
        <p>
          Podemos atualizar estes termos. A data no topo mostra a versão atual, e mudanças importantes são
          avisadas por email. Vale a lei brasileira, inclusive o Código de Defesa do
          Consumidor quando ele se aplicar.
        </p>
      </LegalSection>
      <LegalSection title="Contato">
        <LegalContact />
      </LegalSection>
    </LegalLayout>
  )
}
