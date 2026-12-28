import { MoveButtons } from '@/components/ui/MoveButtons'
import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { PageHeader } from '@/components/ui/PageHeader'
import { limitMessage } from '@/config/planLimits'
import { Select } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  reorderCategories,
  updateCategory,
} from '@/services/categories'
import { fetchMenus } from '@/services/menus'
import { fetchMyRestaurant } from '@/services/restaurants'
import type { Category } from '@/types/database'
import { move } from '@/utils/move'
import { getSelectedMenuId, setSelectedMenuId } from '@/utils/menuSelection'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Tags, Trash2 } from 'lucide-react'
import type { FormEvent } from 'react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

export function CategoriesPage() {
  const qc = useQueryClient()
  const restaurantQuery = useQuery({ queryKey: ['my-restaurant'], queryFn: fetchMyRestaurant })
  const restaurantId = restaurantQuery.data?.id
  const menusQuery = useQuery({
    queryKey: ['menus', restaurantId],
    queryFn: () => fetchMenus(restaurantId!),
    enabled: Boolean(restaurantId),
  })
  const [selectedMenuId, setSelectedMenu] = useState<string | null>(getSelectedMenuId())

  const effectiveMenuId = useMemo(() => {
    const menus = menusQuery.data ?? []
    if (!menus.length) return null
    const exists = selectedMenuId && menus.some((m) => m.id === selectedMenuId)
    return exists ? selectedMenuId : menus.find((m) => m.is_active)?.id ?? menus[0].id
  }, [menusQuery.data, selectedMenuId])

  const listQuery = useQuery({
    queryKey: ['categories', restaurantId, effectiveMenuId],
    queryFn: () => fetchCategories(restaurantId!, effectiveMenuId ?? undefined),
    enabled: Boolean(restaurantId && effectiveMenuId),
  })

  const createMut = useMutation({
    mutationFn: (name: string) => createCategory(restaurantId!, effectiveMenuId!, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories', restaurantId] }),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => updateCategory(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories', restaurantId] }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories', restaurantId] }),
  })

  const orderMut = useMutation({
    mutationFn: (list: Category[]) => reorderCategories(restaurantId!, list.map((c) => c.id)),
    onMutate: (list) => qc.setQueryData(['categories', restaurantId, effectiveMenuId], list),
    onSettled: () => qc.invalidateQueries({ queryKey: ['categories', restaurantId] }),
  })

  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  if (restaurantQuery.isLoading || menusQuery.isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    )
  }

  if (restaurantQuery.isError || menusQuery.isError) {
    return (
      <p className="text-center text-red-600 dark:text-red-400">
        Não foi possível carregar seu restaurante. Atualize a página ou tente novamente.
      </p>
    )
  }

  if (!restaurantQuery.data) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={Tags}
          title="Crie seu restaurante primeiro"
          description="As categorias ficam vinculadas ao seu estabelecimento. Configure o restaurante na página inicial do painel e volte aqui em seguida."
          action={
            <Link to="/app" className={buttonClass('primary')}>
              Ir para início
            </Link>
          }
        />
      </div>
    )
  }

  if (menusQuery.data?.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={Tags}
          title="Crie um cardápio primeiro"
          description="As categorias ficam dentro de um cardápio, e este restaurante ainda não tem nenhum."
          action={
            <Link to="/app/menus" className={buttonClass('primary')}>
              Criar cardápio
            </Link>
          }
        />
      </div>
    )
  }

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    createMut.mutate(newName, { onSuccess: () => setNewName('') })
  }

  function startEdit(id: string, name: string) {
    setEditingId(id)
    setEditName(name)
  }

  function saveEdit() {
    if (!editingId || !editName.trim()) return
    updateMut.mutate(
      { id: editingId, name: editName },
      { onSuccess: () => setEditingId(null) },
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Categorias" description="As seções do cardápio, na ordem em que o cliente vê." />
      <div className="mt-6 sm:max-w-xs">
        <Select
          id="menu-select"
          label="Cardápio"
          value={effectiveMenuId ?? ''}
          onChange={(e) => {
            setSelectedMenu(e.target.value)
            setSelectedMenuId(e.target.value)
          }}
        >
          {(menusQuery.data ?? []).map((menu) => (
            <option key={menu.id} value={menu.id}>
              {menu.name}
            </option>
          ))}
        </Select>
      </div>

      <Card className="mt-6">
        <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Nova categoria"
              name="newCategory"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex.: Pratos principais"
            />
          </div>
          <Button
            type="submit"
            loading={createMut.isPending}
            disabled={!newName.trim() || !effectiveMenuId}
          >
            Adicionar
          </Button>
        </form>
        {createMut.isError ? (
          <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
            {limitMessage((createMut.error as Error).message)}{' '}
            <Link to="/app/plans" className="underline">
              Ver planos disponíveis
            </Link>
          </p>
        ) : null}
      </Card>

      <div className="mt-8">
        {listQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : listQuery.data?.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="Nenhuma categoria"
            description="Adicione a primeira categoria para começar a cadastrar produtos."
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {listQuery.data?.map((c, index, list) => (
              <li key={c.id}>
                <Card className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  {editingId === c.id ? (
                    <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        name={`edit-${c.id}`}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="sm:max-w-xs"
                      />
                      <div className="flex gap-2">
                        <Button type="button" onClick={saveEdit} loading={updateMut.isPending}>
                          Salvar
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => setEditingId(null)}>
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="min-w-0 truncate font-medium text-slate-900 dark:text-slate-100">
                        {c.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <MoveButtons
                          name={c.name}
                          isFirst={index === 0}
                          isLast={index === list.length - 1}
                          onMove={(step) => orderMut.mutate(move(list, index, step))}
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => startEdit(c.id, c.name)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Excluir a categoria "${c.name}"? Os produtos dela ficarão sem categoria.`)) {
                              deleteMut.mutate(c.id)
                            }
                          }}
                          loading={deleteMut.isPending && deleteMut.variables === c.id}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          Excluir
                        </Button>
                      </div>
                    </>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
