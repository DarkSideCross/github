const totalTd = document.querySelector('.total');
const deliveryTd = document.querySelector('.delivery');
const withdrawTd = document.querySelector('.withdraw');
const deliveryTbody = document.querySelector("#tabela tbody");
const spanErrors = document.querySelector('#errors');
let option = 0;

function adicionarLinha (ordersDelivery) {
  ordersDelivery.forEach(orderDelivery => {
    const tr = document.createElement("tr");

    const idDelivery = orderDelivery?.id || '';
    const totalDelivery = orderDelivery?.total.toFixed(2) || '';
    const status = orderDelivery?.status || '';
    const fee = orderDelivery?.fee || '';
    const { is_ifood } = orderDelivery;

    tr.innerHTML = `
      <td class="id-delivery ${ is_ifood ? 'ifood' : '' }">${ idDelivery }</td>
      <td class="total-delivery">${ totalDelivery }</td>
      <td class="motoboy" onclick="listenerMotoboy(this)">N/A</td>
      <td class="status">${ status }</td>
      <td class="fee">${ fee }</td>
    `; 

    const statusTd = tr.querySelector('.status');
    statusTd.addEventListener('click', updateStatus);

    const motoboyTd = tr.querySelector('.motoboy');
    motoboyTd.addEventListener('click', listenerMotoboy);
    
    deliveryTbody.appendChild(tr);
  })
}

const es = new EventSource("/update-orders");
es.addEventListener('tick', (e) => {
  const newOrdersDelivery = JSON.parse(e.data);

  adicionarLinha(newOrdersDelivery);
});
  
async function updateStatus () {
  console.log('this: ', this);
  const id = Number(this.parentNode.querySelector('.id-delivery').innerText);

  const response = await fetch('/update-status', {
    headers: {
      'Content-Type': 'application/json'
    },
    method: 'POST',
    body: JSON.stringify({ id }),
  })

  const { sucess, status } = await response.json();

  if (!sucess) {
    throw new Error('ERRO: requisição para /update-status mal sucedida');
  } 

  this.innerText = status;
}

function listenerMotoboy () {
  if (this.querySelector('input')) {
    return;
  }
  
  const input = document.createElement('input');
  input.value = this.innerText === 'N/A' ? '' : this.innerText; 
  this.innerText = '';

  input.addEventListener('blur', async (evt) => {
    const motoboy = input.value === '' ? 'N/A' : input.value;
    input.remove();
    const id = Number(this.parentNode.querySelector('.id-delivery').innerText);
    
    const response = await fetch('/motoboy', {
      headers: {
        'Content-Type': 'application/json'
      },
      method: 'POST',
      body: JSON.stringify({
        id,
        motoboy
      })
    })
    
    const { sucess } = await response.json();
    
    if (!sucess) {
      throw new Error('ERRO: requisição para /motoboy mal sucedida');
    }
    
    this.innerText = motoboy;
  })

  this.appendChild(input);
  input.focus()
}

document.addEventListener('DOMContentLoaded', () => {
  const motoboysTds = [...document.querySelectorAll('.motoboys-td')];
  motoboysTds.forEach(motoboyTd => {
    motoboyTd.addEventListener('click', listenerMotoboy);
  });
  const statusTds = [...document.querySelectorAll('.status')];
  statusTds.forEach(statsuTd => {
    statsuTd.addEventListener('click', updateStatus);
  })
});