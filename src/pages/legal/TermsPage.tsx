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
          <li>Avise pelo Suporte se desconfiar que alguém entrou na sua conta.</li>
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
          outras pessoas.
        </p>
        <p>
          O pedido, o pagamento e o atendimento acontecem entre o restaurante e o cliente. O CardápioPro
          não participa da venda.
        </p>
      </LegalSection>
      <LegalSection title="Planos e limites">
        <p>
          Cada plano tem limites de cardápios, categorias e pratos, mostrados na página{' '}
          <Link to="/planos" className="underline underline-offset-4">
            Planos
          </Link>
          . O plano Free não tem custo. Antes de qualquer contratação paga, mostramos o preço, a forma de
          pagamento e as regras de renovação e cancelamento.
        </p>
      </LegalSection>
      <LegalSection title="Funcionamento do serviço">
        <p>
          Trabalhamos para manter o cardápio no ar, mas pode haver interrupções por manutenção, falhas ou
          problemas em fornecedores. Recomendamos ter uma versão impressa ou em PDF para emergências.
        </p>
      </LegalSection>
      <LegalSection title="Encerramento">
        <p>
          Você pode pedir o encerramento da conta quando quiser, pelo Suporte. Podemos suspender contas
          que descumpram estes termos ou a lei. Quando for possível, avisamos antes.
        </p>
      </LegalSection>
      <LegalSection title="Mudanças e lei aplicável">
        <p>
          Podemos atualizar estes termos. A data no topo mostra a versão atual, e mudanças importantes são
          avisadas no painel ou por email. Vale a lei brasileira, inclusive o Código de Defesa do
          Consumidor quando ele se aplicar.
        </p>
      </LegalSection>
      <LegalSection title="Contato">
        <LegalContact />
      </LegalSection>
    </LegalLayout>
  )
}
